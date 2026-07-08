import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getHotspotIcon } from "../data/hotspotIcons";
import "./Hotspot.css";

// A hotspot is any interactive area drawn on a scene. It either pops up
// a modal (handled by the parent scene, via onOpenActivity) or navigates
// to another route entirely (type: "link", to: "/some-route").
//
// When onEditRequest is provided (teacher edit mode), a click opens the
// edit form instead of the normal activate behavior - editing takes over
// the hotspot's own click while it's the thing being edited.
export default function Hotspot({
  x,
  y,
  label,
  type,
  activity,
  to,
  icon,
  theme,
  onOpenActivity,
  onEditRequest,
  onDragPointerDown,
}) {
  const [burst, setBurst] = useState(false);
  const navigate = useNavigate();
  const iconEntry = icon ? getHotspotIcon(icon) : null;

  function handleActivate() {
    if (onEditRequest) {
      onEditRequest();
      return;
    }
    setBurst(true);
    setTimeout(() => setBurst(false), 500);
    if (type === "link" && to) navigate(to);
    else onOpenActivity?.(activity);
  }

  return (
    <button
      className={`hotspot tap-target${theme === "light" ? " hotspot--on-light" : ""}${burst ? " hotspot--burst" : ""}${onDragPointerDown ? " hotspot--draggable" : ""}`}
      style={{ left: `${x}%`, top: `${y}%` }}
      onClick={handleActivate}
      onPointerDown={onDragPointerDown}
      aria-label={label}
    >
      <span className="hotspot__ring" aria-hidden="true">
        {iconEntry && <iconEntry.Icon className="hotspot__icon" size={20} />}
      </span>
      <span className="hotspot__label">{label}</span>
    </button>
  );
}
