import { useState } from "react";
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import Hotspot from "./Hotspot";
import ClockHotspot from "./ClockHotspot";
import GamePickerModal from "./games/GamePickerModal";
import { HOTSPOT_ICONS } from "../data/hotspotIcons";
import "./EditableHotspotLayer.css";

const EMPTY_FORM = { label: "", kind: "note", description: "", icon: null, gameId: null, gameTitle: null };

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
    } catch (err) {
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

  return (
    <div
      className={`editable-hotspot-layer${editMode ? " editable-hotspot-layer--edit" : ""}${
        editMode && !allowCreate ? " editable-hotspot-layer--inactive" : ""
      }`}
      onClick={handleSurfaceClick}
    >
      {hotspots.map((h) =>
        h.type === "clock" ? (
          <div key={h.id} data-hotspot-ui className="editable-hotspot-layer__item">
            <ClockHotspot {...h} onOpenActivity={onOpenActivity} />
          </div>
        ) : (
          <div key={h.id} data-hotspot-ui className="editable-hotspot-layer__item">
            <Hotspot
              {...h}
              theme={lightTheme ? "light" : undefined}
              onOpenActivity={onOpenActivity}
              onEditRequest={editMode ? () => openEditForm(h) : undefined}
            />
            {editMode && (
              <button
                type="button"
                data-hotspot-ui
                className="editable-hotspot-layer__delete"
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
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
        )
      )}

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
