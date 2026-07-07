import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./JoinClassScene.css";

export default function JoinClassScene() {
  const { joinClassroomByCode, isFirebaseConfigured } = useAuth();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [joinedName, setJoinedName] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!code.trim()) return;
    setSubmitting(true);
    setError("");
    setJoinedName("");
    try {
      const { className } = await joinClassroomByCode({ code });
      setJoinedName(className);
      setCode("");
    } catch (err) {
      setError(err.message || "Couldn't find that class code.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="join-class-scene">
      <div className="join-class-card">
        <Link to="/settings" className="join-class-card__back">
          ← Back to settings
        </Link>
        <h1>Join a Class</h1>
        <p className="join-class-card__sub">
          Enter the code your teacher gave you.
        </p>

        {!isFirebaseConfigured && (
          <p className="join-class-card__demo-note">
            Demo mode — Firebase isn't connected yet, so joining a class
            can't be saved here.
          </p>
        )}

        <form onSubmit={handleSubmit} className="join-class-card__form">
          <input
            type="text"
            placeholder="Class code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
            autoFocus
          />
          <button type="submit" disabled={submitting || !code.trim()}>
            {submitting ? "Joining…" : "Join class"}
          </button>
        </form>

        {joinedName && (
          <p className="join-class-card__success">
            You've joined <strong>{joinedName}</strong>!
          </p>
        )}
        {error && <p className="join-class-card__error">{error}</p>}
      </div>
    </div>
  );
}
