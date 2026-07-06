import "./NavArrow.css";

const ROTATION = {
  right: 0,
  down: 90,
  left: 180,
  up: 270,
};

export default function NavArrow({ direction, label, onClick }) {
  return (
    <button
      className={`nav-arrow nav-arrow--${direction} tap-target`}
      onClick={onClick}
      aria-label={label}
    >
      <svg
        viewBox="0 0 24 24"
        width="26"
        height="26"
        aria-hidden="true"
        style={{ transform: `rotate(${ROTATION[direction]}deg)` }}
      >
        <path
          d="M9 4 L17 12 L9 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
