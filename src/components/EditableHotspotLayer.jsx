import { useRef, useState } from "react";
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import Hotspot from "./Hotspot";
import ClockHotspot from "./ClockHotspot";
import GamePickerModal from "./games/GamePickerModal";
import { HOTSPOT_ICONS } from "../data/hotspotIcons";
import "./EditableHotspotLayer.css";

const EMPTY_FORM = { label: "", kind: "note", description: "", icon: null, gameId: null, gameTitle: null };
const DRAG_THRESHOLD_PX = 6;

function clampPercent(v) {
  return Math.min(100, Math.max(0, v));
}

export default function EditableHotspotLayer({
  classroomId,
  scene,
  hotspots,
  editMode,
  allowCreate = true,
  lightTheme,
  onOpenActivity,
}) {
  // form is null (nothing open), or { mode: "add"|"edit", id?, x, y, ...EMPTY_FORM fields }
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [gamePickerOpen, setGamePickerOpen] = useState(false);

  // Dragging existing hotspots to reposition them.
  const dragState = useRef(null); // { itemId, startClientX, startClientY, startX, startY, rectWidth, rectHeight, moved }
  const justDraggedRef = useRef(false); // survives past pointerup, read once by the click that follows
  const [ghosts, setGhosts] = useState({}); // itemId -> { x, y }, live preview while dragging

  function handleSurfaceClick(e) {
    if (!editMode || !classroomId || !allowCreate) return;
    if (e.target.closest("[data-hotspot-ui]")) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setForm({ mode: "add", x, y, ...EMPTY_FORM });
    setError("");
  }

  function openEditForm(h) {
    setForm({
      mode: "edit",
      id: h.id,
      x: h.x,
      y: h.y,
      label: h.activity?.title || h.label || "",
      kind: h.activity?.kind || "note",
      description: h.activity?.description || "",
      icon: h.icon || null,
      gameId: h.activity?.gameId || null,
      gameTitle: h.activity?.gameTitle || null,
    });
    setError("");
  }

  function updateForm(patch) {
    setForm((f) => ({ ...f, ...patch }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form?.label.trim()) return;
    setSaving(true);
    setError("");
    const payload = {
      scene,
      x: form.x,
      y: form.y,
      label: form.label.trim(),
      type: "popup",
      icon: form.icon || null,
      activity: {
        title: form.label.trim(),
        kind: form.kind,
        description: form.description.trim(),
        ...(form.kind === "game" && form.gameId
          ? { gameId: form.gameId, gameTitle: form.gameTitle }
          : {}),
      },
    };
    try {
      if (form.mode === "add") {
        await addDoc(collection(db, `classrooms/${classroomId}/hotspots`), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, `classrooms/${classroomId}/hotspots/${form.id}`), payload);
      }
      setForm(null);
    } catch {
      setError("Couldn't save that - try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(hotspotId) {
    if (!classroomId) return;
    await deleteDoc(doc(db, `classrooms/${classroomId}/hotspots/${hotspotId}`));
    if (form?.id === hotspotId) setForm(null);
  }

  // --- Drag to reposition ---------------------------------------------

  function handleItemPointerDown(e, h) {
    if (!editMode) return;
    const rect = e.currentTarget.closest(".editable-hotspot-layer").getBoundingClientRect();
    dragState.current = {
      itemId: h.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: h.x,
      startY: h.y,
      rectWidth: rect.width,
      rectHeight: rect.height,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleLayerPointerMove(e) {
    const state = dragState.current;
    if (!state) return;
    const dxPct = ((e.clientX - state.startClientX) / state.rectWidth) * 100;
    const dyPct = ((e.clientY - state.startClientY) / state.rectHeight) * 100;
    if (!state.moved && Math.hypot(e.clientX - state.startClientX, e.clientY - state.startClientY) > DRAG_THRESHOLD_PX) {
      state.moved = true;
    }
    if (state.moved) {
      const x = clampPercent(state.startX + dxPct);
      const y = clampPercent(state.startY + dyPct);
      setGhosts((g) => ({ ...g, [state.itemId]: { x, y } }));
    }
  }

  async function handleLayerPointerUp() {
    const state = dragState.current;
    dragState.current = null;
    if (!state) return;
    if (!state.moved) return; // treat as a plain click - let onClick/onEditRequest handle it

    justDraggedRef.current = true;
    const ghost = ghosts[state.itemId];
    setGhosts((g) => {
      const next = { ...g };
      delete next[state.itemId];
      return next;
    });
    if (!ghost || !classroomId) return;
    try {
      await updateDoc(doc(db, `classrooms/${classroomId}/hotspots/${state.itemId}`), {
        x: ghost.x,
        y: ghost.y,
      });
    } catch {
      setError("Couldn't save that position - try again.");
    }
  }

  // Called at the top of a hotspot's click handler - swallows exactly the
  // one synthetic click that follows a real drag (pointerup fires, and
  // clears dragState, before that click event arrives - so this needs its
  // own flag rather than re-checking dragState here).
  function consumeJustDragged() {
    if (justDraggedRef.current) {
      justDraggedRef.current = false;
      return true;
    }
    return false;
  }

  return (
    <div
      className={`editable-hotspot-layer${editMode ? " editable-hotspot-layer--edit" : ""}${
        editMode && !allowCreate ? " editable-hotspot-layer--inactive" : ""
      }`}
      onClick={handleSurfaceClick}
      onPointerMove={handleLayerPointerMove}
      onPointerUp={handleLayerPointerUp}
    >
      {hotspots.map((h) => {
        const ghost = ghosts[h.id];
        const pos = ghost || h;
        return h.type === "clock" ? (
          <div
            key={h.id}
            data-hotspot-ui
            className={`editable-hotspot-layer__item${editMode ? " editable-hotspot-layer__item--draggable" : ""}`}
          >
            <ClockHotspot
              {...h}
              x={pos.x}
              y={pos.y}
              onOpenActivity={onOpenActivity}
              onDragPointerDown={editMode ? (e) => handleItemPointerDown(e, h) : undefined}
              consumeJustDragged={editMode ? consumeJustDragged : undefined}
            />
          </div>
        ) : (
          <div
            key={h.id}
            data-hotspot-ui
            className={`editable-hotspot-layer__item${editMode ? " editable-hotspot-layer__item--draggable" : ""}`}
          >
            <Hotspot
              {...h}
              x={pos.x}
              y={pos.y}
              theme={lightTheme ? "light" : undefined}
              onOpenActivity={onOpenActivity}
              onDragPointerDown={editMode ? (e) => handleItemPointerDown(e, h) : undefined}
              onEditRequest={
                editMode
                  ? () => {
                      if (consumeJustDragged()) return;
                      openEditForm(h);
                    }
                  : undefined
              }
            />
            {editMode && (
              <button
                type="button"
                data-hotspot-ui
                className="editable-hotspot-layer__delete"
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(h.id);
                }}
                aria-label={`Delete ${h.label}`}
              >
                ×
              </button>
            )}
          </div>
        );
      })}

      {form && (
        <form
          data-hotspot-ui
          className="edit-hotspot-form"
          style={{ left: `${form.x}%`, top: `${form.y}%` }}
          onClick={(e) => e.stopPropagation()}
          onSubmit={handleSubmit}
        >
          <input
            placeholder="Label (e.g. Vocabulary Game)"
            value={form.label}
            onChange={(e) => updateForm({ label: e.target.value })}
            autoFocus
            required
          />
          <select value={form.kind} onChange={(e) => updateForm({ kind: e.target.value })}>
            <option value="note">Note</option>
            <option value="game">Game</option>
          </select>

          {form.kind === "game" && (
            <div className="edit-hotspot-form__game">
              {form.gameId ? (
                <p className="edit-hotspot-form__game-attached">
                  Attached: <strong>{form.gameTitle}</strong>
                </p>
              ) : (
                <p className="edit-hotspot-form__game-attached edit-hotspot-form__game-attached--empty">
                  No game attached yet
                </p>
              )}
              <button type="button" onClick={() => setGamePickerOpen(true)}>
                {form.gameId ? "Change game" : "Choose a game"}
              </button>
            </div>
          )}

          <textarea
            placeholder="Optional note for students (shown above the game)"
            value={form.description}
            onChange={(e) => updateForm({ description: e.target.value })}
            rows={2}
          />

          <div className="edit-hotspot-form__icons">
            <button
              type="button"
              className={`edit-hotspot-form__icon-btn${!form.icon ? " edit-hotspot-form__icon-btn--selected" : ""}`}
              onClick={() => updateForm({ icon: null })}
              aria-label="No icon"
              title="No icon"
            >
              —
            </button>
            {HOTSPOT_ICONS.map(({ id, label, Icon }) => (
              <button
                type="button"
                key={id}
                className={`edit-hotspot-form__icon-btn${form.icon === id ? " edit-hotspot-form__icon-btn--selected" : ""}`}
                onClick={() => updateForm({ icon: id })}
                aria-label={label}
                title={label}
              >
                <Icon size={16} />
              </button>
            ))}
          </div>

          {error && <p className="edit-hotspot-form__error">{error}</p>}
          <div className="edit-hotspot-form__actions">
            {form.mode === "edit" && (
              <button
                type="button"
                className="edit-hotspot-form__delete"
                onClick={() => handleDelete(form.id)}
              >
                Delete
              </button>
            )}
            <button type="button" onClick={() => setForm(null)}>
              Cancel
            </button>
            <button type="submit" disabled={saving}>
              {saving ? "…" : form.mode === "add" ? "Add" : "Save"}
            </button>
          </div>
        </form>
      )}

      {gamePickerOpen && (
        <GamePickerModal
          onClose={() => setGamePickerOpen(false)}
          onSelect={(game) => {
            updateForm({ gameId: game.id, gameTitle: game.title });
            setGamePickerOpen(false);
          }}
        />
      )}
    </div>
  );
}
