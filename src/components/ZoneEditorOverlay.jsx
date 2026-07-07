import { useRef, useState } from "react";
import "./ZoneEditorOverlay.css";

let zoneIdCounter = 0;
function newZoneId() {
  zoneIdCounter += 1;
  return `zone-${Date.now()}-${zoneIdCounter}`;
}

// Draw mode: pointer-down starts a rectangle, drag resizes it, pointer-up
// commits it as a new zone. Percentages are relative to the surface this
// overlay is placed inside (same element hotspots/board items use), so
// zones line up with everything else without any extra math elsewhere.
export default function ZoneEditorOverlay({ zones, onSaveZones, onClose }) {
  const [draft, setDraft] = useState(null); // { startX, startY, x, y, width, height }
  const containerRef = useRef(null);

  function pointToPercent(e) {
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    return { x, y };
  }

  function handlePointerDown(e) {
    if (e.target.closest("[data-zone-ui]")) return;
    const { x, y } = pointToPercent(e);
    setDraft({ startX: x, startY: y, x, y, width: 0, height: 0 });
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e) {
    if (!draft) return;
    const { x, y } = pointToPercent(e);
    const left = Math.min(draft.startX, x);
    const top = Math.min(draft.startY, y);
    setDraft({
      ...draft,
      x: left,
      y: top,
      width: Math.abs(x - draft.startX),
      height: Math.abs(y - draft.startY),
    });
  }

  function handlePointerUp() {
    if (!draft) return;
    if (draft.width > 2 && draft.height > 2) {
      onSaveZones([
        ...zones,
        { id: newZoneId(), x: draft.x, y: draft.y, width: draft.width, height: draft.height },
      ]);
    }
    setDraft(null);
  }

  function handleDeleteZone(id) {
    onSaveZones(zones.filter((z) => z.id !== id));
  }

  return (
    <div
      ref={containerRef}
      className="zone-editor-overlay"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <div className="zone-editor-overlay__banner" data-zone-ui>
        <span>Drag to draw an allowed area for text/images</span>
        <button type="button" onClick={onClose}>
          Done
        </button>
      </div>

      {zones.map((z) => (
        <div
          key={z.id}
          className="zone-editor-overlay__zone"
          style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.width}%`, height: `${z.height}%` }}
        >
          <button
            type="button"
            data-zone-ui
            className="zone-editor-overlay__delete"
            onClick={() => handleDeleteZone(z.id)}
            aria-label="Delete zone"
          >
            ×
          </button>
        </div>
      ))}

      {draft && (
        <div
          className="zone-editor-overlay__zone zone-editor-overlay__zone--draft"
          style={{
            left: `${draft.x}%`,
            top: `${draft.y}%`,
            width: `${draft.width}%`,
            height: `${draft.height}%`,
          }}
        />
      )}
    </div>
  );
}
