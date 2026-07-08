import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./TopBar.css";

export default function TopBar({ rightExtra }) {
  const { user, parentModeUnlocked, isPreviewing, previewRole, exitPreview } = useAuth();

  return (
    <header className="top-bar">
      <div className="top-bar__identity">
        <span className="top-bar__name">{user?.displayName}</span>
        {parentModeUnlocked && (
          <span className="top-bar__badge">Parent View</span>
        )}
        {isPreviewing && (
          <span className="top-bar__badge top-bar__badge--preview">
            Previewing: {previewRole}
            <button onClick={exitPreview} aria-label="Exit preview">
              ×
            </button>
          </span>
        )}
      </div>
      <div className="top-bar__right">
        {rightExtra}
        <Link to="/settings" className="top-bar__settings tap-target" aria-label="Settings">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.4-3.5c0 .32-.02.63-.07.94l2.03 1.58a.5.5 0 0 1 .12.64l-1.92 3.32a.5.5 0 0 1-.6.22l-2.4-.96c-.5.38-1.05.7-1.64.94l-.36 2.55a.5.5 0 0 1-.5.43h-3.84a.5.5 0 0 1-.5-.43l-.36-2.55a6.9 6.9 0 0 1-1.64-.94l-2.4.96a.5.5 0 0 1-.6-.22L2.8 15.16a.5.5 0 0 1 .12-.64l2.03-1.58a6.8 6.8 0 0 1 0-1.88L2.92 9.48a.5.5 0 0 1-.12-.64l1.92-3.32a.5.5 0 0 1 .6-.22l2.4.96c.5-.38 1.05-.7 1.64-.94l.36-2.55A.5.5 0 0 1 10.22 2h3.84a.5.5 0 0 1 .5.43l.36 2.55c.59.24 1.14.56 1.64.94l2.4-.96a.5.5 0 0 1 .6.22l1.92 3.32a.5.5 0 0 1-.12.64l-2.03 1.58c.05.31.07.62.07.94Z"
            />
          </svg>
        </Link>
      </div>
    </header>
  );
}
