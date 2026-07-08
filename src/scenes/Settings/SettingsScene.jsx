import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./SettingsScene.css";

const PREVIEW_ROLES = [
  { value: "student", label: "Student" },
  { value: "teacher", label: "Teacher" },
  { value: "school_admin", label: "School Admin" },
];

export default function SettingsScene() {
  const {
    user,
    logout,
    setParentPin,
    verifyParentPin,
    parentModeUnlocked,
    unlockParentMode,
    exitParentMode,
    effectiveRole,
    effectiveIsSiteAdmin,
    isPreviewing,
    previewRole,
    startPreview,
    exitPreview,
  } = useAuth();
  const navigate = useNavigate();

  const [pinInput, setPinInput] = useState("");
  const [newPin, setNewPin] = useState("");
  const [mode] = useState(
    user?.parentPinSet ? "enter" : "create"
  ); // "enter" | "create"
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPinPrompt, setShowPinPrompt] = useState(false);

  function handleToggleParentMode() {
    if (parentModeUnlocked) {
      exitParentMode();
      return;
    }
    setError("");
    setShowPinPrompt(true);
  }

  async function handleCreatePin(e) {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(newPin)) {
      setError("Use 4-6 digits so it's easy to remember.");
      return;
    }
    setSubmitting(true);
    try {
      await setParentPin(newPin);
      unlockParentMode();
      setShowPinPrompt(false);
      setError("");
      setNewPin("");
    } catch {
      setError("Couldn't save that PIN - try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEnterPin(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const valid = await verifyParentPin(pinInput);
      if (!valid) {
        setError("That PIN doesn't match - try again.");
        return;
      }
      unlockParentMode();
      setShowPinPrompt(false);
      setPinInput("");
      setError("");
    } catch {
      setError("Couldn't check that PIN - try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="settings-scene">
      <div className="settings-card">
        <Link to="/classroom" className="settings-card__back">
          ← Back to class
        </Link>
        <h1 className="settings-card__title">Settings</h1>
        <p className="settings-card__signed-in">
          Signed in as <strong>{user?.displayName}</strong> ({user?.role})
        </p>

        {user?.isSiteAdmin && (
          <section className="settings-section settings-section--preview">
            <h2>Preview Mode</h2>
            <p>
              See the app as another role would, without creating separate
              accounts. This only changes what you see — your real
              permissions never change.
            </p>
            <div className="settings-section__preview-options">
              <button
                className={!isPreviewing ? "settings-section__preview-btn--active" : ""}
                onClick={exitPreview}
              >
                My real role ({user.role})
              </button>
              {PREVIEW_ROLES.map((r) => (
                <button
                  key={r.value}
                  className={previewRole === r.value ? "settings-section__preview-btn--active" : ""}
                  onClick={() => startPreview(r.value)}
                >
                  Preview as {r.label}
                </button>
              ))}
            </div>
          </section>
        )}

        {effectiveRole === "student" && (
          <section className="settings-section">
            <div className="settings-section__row">
              <div>
                <h2>Parent View</h2>
                <p>
                  A parent can check progress here without needing a separate
                  account — just switch this on with the family PIN.
                </p>
              </div>
              <button
                role="switch"
                aria-checked={parentModeUnlocked}
                className={`switch tap-target${parentModeUnlocked ? " switch--on" : ""}`}
                onClick={handleToggleParentMode}
              >
                <span className="switch__thumb" />
              </button>
            </div>

            {parentModeUnlocked && (
              <button
                className="settings-section__link-button"
                onClick={() => navigate("/parent")}
              >
                Go to Parent Dashboard →
              </button>
            )}
          </section>
        )}

        {effectiveRole === "student" && (
          <section className="settings-section">
            <h2>Classes</h2>
            <p>Join another class with a code from your teacher.</p>
            <button
              className="settings-section__link-button"
              onClick={() => navigate("/join-class")}
            >
              Join a class →
            </button>
          </section>
        )}

        {effectiveRole === "teacher" && (
          <section className="settings-section">
            <h2>Classes</h2>
            <p>Create classes and manage their class codes.</p>
            <button
              className="settings-section__link-button"
              onClick={() => navigate("/teacher/classes")}
            >
              Manage my classes →
            </button>
          </section>
        )}

        {effectiveRole === "teacher" && (
          <section className="settings-section">
            <h2>Game Library</h2>
            <p>Build and browse Matching Pairs games shared by all teachers.</p>
            <button
              className="settings-section__link-button"
              onClick={() => navigate("/teacher/games")}
            >
              Open game library →
            </button>
          </section>
        )}

        {effectiveRole === "school_admin" && (
          <section className="settings-section">
            <h2>School</h2>
            <p>Manage your school profile and invite teachers.</p>
            <button
              className="settings-section__link-button"
              onClick={() => navigate("/school")}
            >
              School dashboard →
            </button>
            <button
              className="settings-section__link-button"
              onClick={() => navigate("/management")}
            >
              Management portal (teachers, classes, students) →
            </button>
          </section>
        )}

        {effectiveIsSiteAdmin && effectiveRole !== "school_admin" && (
          <section className="settings-section">
            <h2>Management portal</h2>
            <p>Site-admin access — view any school's teachers, classes, and students.</p>
            <button
              className="settings-section__link-button"
              onClick={() => navigate("/management")}
            >
              Open management portal →
            </button>
            <button
              className="settings-section__link-button"
              onClick={() => navigate("/school")}
            >
              {user?.orgId ? "Your school's info" : "Create a school (site-admin)"} →
            </button>
          </section>
        )}

        <section className="settings-section">
          <h2>Account</h2>
          <button className="settings-section__danger" onClick={logout}>
            Log out
          </button>
        </section>
      </div>

      {showPinPrompt && (
        <div className="pin-backdrop" onClick={() => setShowPinPrompt(false)}>
          <form
            className="pin-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={mode === "create" ? handleCreatePin : handleEnterPin}
          >
            {mode === "create" ? (
              <>
                <h2>Set a family PIN</h2>
                <p>Parents will enter this PIN to switch into Parent View.</p>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="4–6 digits"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  autoFocus
                />
              </>
            ) : (
              <>
                <h2>Enter family PIN</h2>
                <p>Ask a parent for the PIN to continue.</p>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="PIN"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  autoFocus
                />
              </>
            )}
            {error && <p className="pin-card__error">{error}</p>}
            <div className="pin-card__actions">
              <button
                type="button"
                className="pin-card__cancel"
                onClick={() => setShowPinPrompt(false)}
              >
                Cancel
              </button>
              <button type="submit" className="pin-card__confirm" disabled={submitting}>
                {submitting ? "…" : mode === "create" ? "Save PIN" : "Unlock"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
