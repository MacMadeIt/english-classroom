import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Hotspot.css";

// A hotspot is any interactive area drawn on a scene. It either pops up
// a modal (handled by the parent scene, via onOpenActivity) or navigates
// to another route entirely (type: "link", to: "/some-route").
export default function Hotspot({ x, y, label, type, activity, to, icon, theme, onOpenActivity }) {
  const [burst, setBurst] = useState(false);
  const navigate = useNavigate();

  function handleActivate() {
    setBurst(true);
    setTimeout(() => setBurst(false), 500);
    if (type === "link" && to) navigate(to);
    else onOpenActivity?.(activity);
  }

  return (
    <button
      className={`hotspot tap-target${theme === "light" ? " hotspot--on-light" : ""}${burst ? " hotspot--burst" : ""}`}
      style={{ left: `${x}%`, top: `${y}%` }}
      onClick={handleActivate}
      aria-label={label}
    >
      <span className="hotspot__ring" aria-hidden="true">
        {icon && <span className="hotspot__icon">{icon}</span>}
      </span>
      <span className="hotspot__label">{label}</span>
    </button>
  );
}
