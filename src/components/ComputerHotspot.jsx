import { useRef, useState } from "react";
import { Monitor } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useStaticHotspotPosition } from "../hooks/useStaticHotspotPosition";
import "./Hotspot.css";

const HOTSPOT_ID = "computer";
// Fallback used until a site admin repositions it (or before Firebase is
// connected) - TUNE ME initially to line up with wherever the computer
// is drawn in back.png; after that, drag it in Edit Mode as a site admin.
const DEFAULT_POSITION = { x: 68, y: 55 };

export default function ComputerHotspot({ editMode, onOpenActivity }) {
  const { user } = useAuth();
  const { position, savePosition } = useStaticHotspotPosition(HOTSPOT_ID, DEFAULT_POSITION);
  const canReposition = editMode && user?.isSiteAdmin;

  const dragState = useRef(null);
  const [ghost, setGhost] = useState(null);
  const pos = ghost || position;

  function handleClick() {
    if (dragState.current?.moved) return;
    onOpenActivity?.({
      title: "Computer",
      kind: "computer",
      description: "Standard practice activities, available in every classroom.",
    });
  }

  function handlePointerDown(e) {
    if (!canReposition) return;
    const rect = e.currentTarget.parentElement.getBoundingClientRect();
    dragState.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: position.x,
      startY: position.y,
      rectWidth: rect.width,
      rectHeight: rect.height,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e) {
    const state = dragState.current;
    if (!state) return;
    const dx = ((e.clientX - state.startClientX) / state.rectWidth) * 100;
    const dy = ((e.clientY - state.startClientY) / state.rectHeight) * 100;
    if (!state.moved && Math.hypot(e.clientX - state.startClientX, e.clientY - state.startClientY) > 6) {
      state.moved = true;
    }
    if (state.moved) {
      setGhost({
        x: Math.min(100, Math.max(0, state.startX + dx)),
        y: Math.min(100, Math.max(0, state.startY + dy)),
      });
    }
  }

  async function handlePointerUp() {
    const state = dragState.current;
    if (state?.moved && ghost) {
      await savePosition(ghost.x, ghost.y);
    }
    setGhost(null);
    // dragState.current is read by handleClick synchronously right after
    // pointerup's click event, so clear it on a delay rather than here.
    setTimeout(() => {
      dragState.current = null;
    }, 0);
  }

  return (
    <button
      className={`hotspot tap-target${canReposition ? " hotspot--draggable" : ""}`}
      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      aria-label="Computer"
    >
      <span className="hotspot__ring" aria-hidden="true">
        <Monitor className="hotspot__icon" size={20} />
      </span>
      <span className="hotspot__label">
        {canReposition ? "Computer (drag to move)" : "Computer"}
      </span>
    </button>
  );
}
