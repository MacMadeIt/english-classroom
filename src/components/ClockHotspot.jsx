import { useEffect, useRef, useState } from "react";
import "./ClockHotspot.css";

const PHASE = {
  IDLE: "idle",
  WINDING: "winding",
  FLYING: "flying",
  HIDDEN: "hidden",
};

const WIND_MS = 700;
const FLY_MS = 650;
const HIDDEN_MS = 2200;

export default function ClockHotspot({ x, y, size = 64, label, activity, onOpenActivity }) {
  const [phase, setPhase] = useState(PHASE.IDLE);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const isAnimating = phase === PHASE.WINDING || phase === PHASE.FLYING;

  function handleClick() {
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
        className="clock-hotspot-hit tap-target"
        style={{ width: size, height: size }}
        onClick={handleClick}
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
