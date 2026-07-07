import { useRef, useState } from "react";
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";
import "./BoardItemsLayer.css";

const MIN_SIZE = 5; // percent
const DEFAULT_TEXT_WIDTH = 20;
const DEFAULT_TEXT_HEIGHT = 8;
const DEFAULT_IMAGE_WIDTH = 25;
const DEFAULT_IMAGE_HEIGHT = 20;

function computeEnvelope(zones) {
  if (!zones.length) return null;
  return {
    minX: Math.min(...zones.map((z) => z.x)),
    minY: Math.min(...zones.map((z) => z.y)),
    maxX: Math.max(...zones.map((z) => z.x + z.width)),
    maxY: Math.max(...zones.map((z) => z.y + z.height)),
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function isInsideAnyZone(zones, x, y) {
  return zones.some((z) => x >= z.x && x <= z.x + z.width && y >= z.y && y <= z.y + z.height);
}

// NOTE: clamping during drag/resize uses the combined bounding envelope
// of all zones for this scene, not each zone's exact shape. Fine for the
// common case (one or two simple rectangles); a teacher with oddly
// arranged, non-overlapping zones could drag an item into the gap
// between them. Good enough for v1 - revisit if that becomes an issue.
export default function BoardItemsLayer({ classroomId, scene, items, zones, editMode, allowCreate = true }) {
  const containerRef = useRef(null);
  const dragState = useRef(null);
  const fileInputRef = useRef(null);
  const [ghosts, setGhosts] = useState({});
  const [editingTextId, setEditingTextId] = useState(null);
  const [textDraft, setTextDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const envelope = computeEnvelope(zones);
  const hasZones = Boolean(envelope);

  function getRect() {
    return containerRef.current.getBoundingClientRect();
  }

  function toPercent(deltaPx, totalPx) {
    return (deltaPx / totalPx) * 100;
  }

  function handleDragStart(e, item) {
    if (!editMode) return;
    e.stopPropagation();
    const rect = getRect();
    dragState.current = {
      mode: "move",
      itemId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: item.x,
      startY: item.y,
      width: item.width,
      height: item.height,
      rectWidth: rect.width,
      rectHeight: rect.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleResizeStart(e, item) {
    if (!editMode) return;
    e.stopPropagation();
    const rect = getRect();
    dragState.current = {
      mode: "resize",
      itemId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      x: item.x,
      y: item.y,
      startWidth: item.width,
      startHeight: item.height,
      rectWidth: rect.width,
      rectHeight: rect.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e) {
    const state = dragState.current;
    if (!state) return;
    const dxPct = toPercent(e.clientX - state.startClientX, state.rectWidth);
    const dyPct = toPercent(e.clientY - state.startClientY, state.rectHeight);

    if (state.mode === "move") {
      let x = state.startX + dxPct;
      let y = state.startY + dyPct;
      if (envelope) {
        x = clamp(x, envelope.minX, envelope.maxX - state.width);
        y = clamp(y, envelope.minY, envelope.maxY - state.height);
      }
      setGhosts((g) => ({ ...g, [state.itemId]: { x, y, width: state.width, height: state.height } }));
    } else {
      let width = Math.max(MIN_SIZE, state.startWidth + dxPct);
      let height = Math.max(MIN_SIZE, state.startHeight + dyPct);
      if (envelope) {
        width = Math.min(width, envelope.maxX - state.x);
        height = Math.min(height, envelope.maxY - state.y);
      }
      setGhosts((g) => ({ ...g, [state.itemId]: { x: state.x, y: state.y, width, height } }));
    }
  }

  async function handlePointerUp() {
    const state = dragState.current;
    if (!state) return;
    const ghost = ghosts[state.itemId];
    dragState.current = null;
    if (!ghost) return;
    try {
      await updateDoc(doc(db, `classrooms/${classroomId}/boardItems/${state.itemId}`), {
        x: ghost.x,
        y: ghost.y,
        width: ghost.width,
        height: ghost.height,
      });
    } catch (err) {
      setError("Couldn't save that position - try again.");
    }
    setGhosts((g) => {
      const next = { ...g };
      delete next[state.itemId];
      return next;
    });
  }

  function handleSurfaceClick(e) {
    if (!editMode || !classroomId || !hasZones || !allowCreate) return;
    if (e.target.closest("[data-board-item-ui]")) return;

    const rect = getRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    if (!isInsideAnyZone(zones, x, y)) {
      setError("Text and images can only go inside the marked board area.");
      return;
    }
    setError("");
    createTextBoxAt(x, y);
  }

  async function createTextBoxAt(x, y) {
    const width = Math.min(DEFAULT_TEXT_WIDTH, envelope.maxX - envelope.minX);
    const height = Math.min(DEFAULT_TEXT_HEIGHT, envelope.maxY - envelope.minY);
    const clampedX = clamp(x, envelope.minX, envelope.maxX - width);
    const clampedY = clamp(y, envelope.minY, envelope.maxY - height);
    try {
      const docRef = await addDoc(collection(db, `classrooms/${classroomId}/boardItems`), {
        scene,
        type: "text",
        content: "",
        x: clampedX,
        y: clampedY,
        width,
        height,
        createdAt: serverTimestamp(),
      });
      setEditingTextId(docRef.id);
      setTextDraft("");
    } catch (err) {
      setError("Couldn't add that - try again.");
    }
  }

  function handleUploadClick() {
    if (!hasZones) return;
    fileInputRef.current?.click();
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !hasZones || !classroomId) return;
    setUploading(true);
    setError("");
    try {
      const path = `classrooms/${classroomId}/board-images/${Date.now()}-${file.name}`;
      const fileRef = storageRef(storage, path);
      await uploadBytes(fileRef, file);
      const imageUrl = await getDownloadURL(fileRef);

      const width = Math.min(DEFAULT_IMAGE_WIDTH, envelope.maxX - envelope.minX);
      const height = Math.min(DEFAULT_IMAGE_HEIGHT, envelope.maxY - envelope.minY);

      await addDoc(collection(db, `classrooms/${classroomId}/boardItems`), {
        scene,
        type: "image",
        imageUrl,
        x: envelope.minX,
        y: envelope.minY,
        width,
        height,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      setError("Couldn't upload that image - try again.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(itemId) {
    await deleteDoc(doc(db, `classrooms/${classroomId}/boardItems/${itemId}`));
    if (editingTextId === itemId) setEditingTextId(null);
  }

  async function handleSaveText(itemId) {
    if (!textDraft.trim()) {
      await handleDelete(itemId);
      return;
    }
    await updateDoc(doc(db, `classrooms/${classroomId}/boardItems/${itemId}`), {
      content: textDraft.trim(),
    });
    setEditingTextId(null);
  }

  return (
    <div
      ref={containerRef}
      className={`board-items-layer${editMode ? " board-items-layer--edit" : ""}${
        editMode && !allowCreate ? " board-items-layer--inactive" : ""
      }`}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onClick={handleSurfaceClick}
    >
      {items.map((item) => {
        const ghost = ghosts[item.id];
        const box = ghost || item;
        return (
          <div
            key={item.id}
            data-board-item-ui
            className={`board-item board-item--${item.type}${editMode ? " board-item--edit" : ""}`}
            style={{
              left: `${box.x}%`,
              top: `${box.y}%`,
              width: `${box.width}%`,
              height: `${box.height}%`,
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => handleDragStart(e, item)}
          >
            {item.type === "text" ? (
              <div className="board-item__content">
                <span className="board-item__text">{item.content}</span>
              </div>
            ) : (
              <div className="board-item__content">
                <img src={item.imageUrl} alt="" className="board-item__image" draggable={false} />
              </div>
            )}

            {editMode && (
              <>
                {item.type === "text" && (
                  <button
                    type="button"
                    data-board-item-ui
                    className="board-item__edit-btn"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingTextId(item.id);
                      setTextDraft(item.content);
                    }}
                    aria-label="Edit text"
                  >
                    ✎
                  </button>
                )}
                <button
                  type="button"
                  data-board-item-ui
                  className="board-item__delete-btn"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(item.id);
                  }}
                  aria-label="Delete"
                >
                  ×
                </button>
                <div
                  data-board-item-ui
                  className="board-item__resize-handle"
                  onPointerDown={(e) => handleResizeStart(e, item)}
                />
              </>
            )}
          </div>
        );
      })}

      {editingTextId && (
        <div className="board-item-text-editor" data-board-item-ui onClick={(e) => e.stopPropagation()}>
          <textarea
            value={textDraft}
            onChange={(e) => setTextDraft(e.target.value)}
            placeholder="Type here…"
            autoFocus
            rows={3}
          />
          <div className="board-item-text-editor__actions">
            <button type="button" onClick={() => handleDelete(editingTextId)}>
              Delete
            </button>
            <button type="button" onClick={() => handleSaveText(editingTextId)}>
              Save
            </button>
          </div>
        </div>
      )}

      {editMode && allowCreate && (
        <div className="board-items-toolbar" data-board-item-ui onClick={(e) => e.stopPropagation()}>
          {hasZones ? (
            <>
              <span>Tap the board to add text</span>
              <button type="button" onClick={handleUploadClick} disabled={uploading}>
                {uploading ? "Uploading…" : "+ Upload image"}
              </button>
            </>
          ) : (
            <span>No board area defined for this wall yet</span>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
        </div>
      )}

      {error && (
        <p className="board-items-layer__error" data-board-item-ui>
          {error}
        </p>
      )}
    </div>
  );
}
