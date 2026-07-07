import { Monitor } from "lucide-react";
import "./Hotspot.css";

// TUNE ME: x/y should line up with wherever the computer is drawn in
// back.png.
export const COMPUTER_HOTSPOT_POSITION = { x: 68, y: 55 };

// Static for now - this is intentionally NOT a Firestore-backed hotspot.
// It's standard content every classroom gets, not something a teacher or
// school can add/remove/edit. The "activity" list here stands in for
// real game engines that don't exist yet.
//
// FUTURE: add a live RSS reader here (kid-appropriate news/current-events
// feed). Skipped entirely for now - will need a Cloud Function to fetch
// feeds server-side (browsers block cross-origin RSS/XML requests), so
// it's its own follow-up piece, not a quick add.
export const COMPUTER_ACTIVITIES = [
  { title: "Typing Practice", description: "Coming soon." },
  { title: "Word Search Puzzle", description: "Coming soon." },
  { title: "Grammar Quiz", description: "Coming soon." },
  { title: "Vocabulary Flashcards", description: "Coming soon." },
];

export default function ComputerHotspot({ onOpenActivity }) {
  const { x, y } = COMPUTER_HOTSPOT_POSITION;

  function handleClick() {
    onOpenActivity?.({
      title: "Computer",
      kind: "computer",
      description:
        "Standard practice activities, available in every classroom.",
    });
  }

  return (
    <button
      className="hotspot tap-target"
      style={{ left: `${x}%`, top: `${y}%` }}
      onClick={handleClick}
      aria-label="Computer"
    >
      <span className="hotspot__ring" aria-hidden="true">
        <Monitor className="hotspot__icon" size={20} />
      </span>
      <span className="hotspot__label">Computer</span>
    </button>
  );
}
