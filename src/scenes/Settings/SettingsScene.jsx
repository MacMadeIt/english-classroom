import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./SettingsScene.css";

export default function SettingsScene() {
  const {
    user,
    logout,
    setParentPin,
    parentModeUnlocked,
    unlockParentMode,
    exitParentMode,
  } = useAuth();
  const navigate = useNavigate();

  const [pinInput, setPinInput] = useState("");
  const [newPin, setNewPin] = useState("");
  const [mode, setMode] = useState(
    user?.parentPinSet ? "enter" : "create"
  ); // "enter" | "create"
  const [error, setError] = useState("");
  const [showPinPrompt, setShowPinPrompt] = useState(false);

  function handleToggleParentMode() {
    if (parentModeUnlocked) {
      exitParentMode();
      return;
    }
    setShowPinPrompt(true);
  }

  async function handleCreatePin(e) {
    e.preventDefault();
    if (newPin.length < 4) {
      setError("Use at least 4 digits so it's easy to remember.");
      return;
    }
    await setParentPin(newPin);
    unlockParentMode();
    setShowPinPrompt(false);
    setError("");
  }

  function handleEnterPin(e) {
    e.preventDefault();
    // NOTE: real PIN verification happens server-side (Cloud Function)
    // against the stored hash. This demo just unlocks — wire this up
    // to an actual check before shipping.
    unlockParentMode();
    setShowPinPrompt(false);
    setPinInput("");
    setError("");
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
              <button type="submit" className="pin-card__confirm">
                {mode === "create" ? "Save PIN" : "Unlock"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
