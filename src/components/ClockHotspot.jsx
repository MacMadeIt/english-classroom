import { useEffect, useRef, useState } from "react";
import "./ClockHotspot.css";

// The clock itself is drawn into the wall image now (not this component).
// This just places an invisible clickable circle exactly on top of that
// drawn clock. On click, a matching illustrated clock face fades in over
// the real one, winds up, flies off screen, then disappears - which
// reveals the real (static) clock in the image underneath again, making
// it look like it flew off and came back a few seconds later.
//
// TUNING: x/y are % position within the wall image, size is the overlay
// clock's diameter in px. Adjust these three to line up with wherever
// the clock actually sits in your front.png image.

const PHASE = {
  IDLE: "idle",
  WINDING: "winding",
  FLYING: "flying",
  HIDDEN: "hidden",
};

const WIND_MS = 700;
const FLY_MS = 650;
const HIDDEN_MS = 2200;

export default function ClockHotspot({ x, y, size = 64, label, activity, onOpenActivity, onDragPointerDown, consumeJustDragged }) {
  const [phase, setPhase] = useState(PHASE.IDLE);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const isAnimating = phase === PHASE.WINDING || phase === PHASE.FLYING;

  function handleClick() {
    if (consumeJustDragged?.()) return;
    if (phase !== PHASE.IDLE) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      onOpenActivity?.(activity);
      return;
    }

    setPhase(PHASE.WINDING);
    timers.current.push(
      setTimeout(() => setPhase(PHASE.FLYING), WIND_MS),
      setTimeout(() => {
        setPhase(PHASE.HIDDEN);
        onOpenActivity?.(activity);
      }, WIND_MS + FLY_MS),
      setTimeout(() => setPhase(PHASE.IDLE), WIND_MS + FLY_MS + HIDDEN_MS)
    );
  }

  return (
    <div className="clock-hotspot-wrap" style={{ left: `${x}%`, top: `${y}%` }}>
      <button
        className={`clock-hotspot-hit tap-target${onDragPointerDown ? " clock-hotspot-hit--draggable" : ""}`}
        style={{ width: size, height: size }}
        onClick={handleClick}
        onPointerDown={onDragPointerDown}
        aria-label={label}
      >
        {phase === PHASE.IDLE && <span className="clock-hotspot__ring" aria-hidden="true" />}

        {isAnimating && (
          <svg
            className={`clock-hotspot-face clock-hotspot--${phase}`}
            viewBox="0 0 100 100"
            width={size}
            height={size}
          >
            <circle cx="50" cy="50" r="46" fill="#fff" stroke="#2b2b2b" strokeWidth="4" />
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              const x1 = 50 + 38 * Math.sin(angle);
              const y1 = 50 - 38 * Math.cos(angle);
              const x2 = 50 + 44 * Math.sin(angle);
              const y2 = 50 - 44 * Math.cos(angle);
              return (
                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2b2b2b" strokeWidth="2" />
              );
            })}
            <line
              className="clock-hotspot__hand clock-hotspot__hand--hour"
              x1="50"
              y1="50"
              x2="50"
              y2="30"
              stroke="#2b2b2b"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line
              className="clock-hotspot__hand clock-hotspot__hand--minute"
              x1="50"
              y1="50"
              x2="50"
              y2="18"
              stroke="#3a7ca5"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="50" cy="50" r="3.5" fill="#2b2b2b" />
          </svg>
        )}
      </button>
    </div>
  );
}
