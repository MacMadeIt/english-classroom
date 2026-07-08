import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { addDoc, collection, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import { db, isFirebaseConfigured } from "../../firebase";
import "./GameBuilderScene.css";

let rowIdCounter = 0;
function newRow(term = "", definition = "") {
  rowIdCounter += 1;
  return { id: `row-${rowIdCounter}`, term, definition };
}

export default function GameBuilderScene() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const cloneFrom = location.state?.cloneFrom || null;
  const editGame = location.state?.editGame || null; // { gameId, contentSetId, title, subject, visibility, items }

  const [title, setTitle] = useState(
    editGame ? editGame.title : cloneFrom ? `Copy of ${cloneFrom.title}` : ""
  );
  const [subject, setSubject] = useState(editGame?.subject || cloneFrom?.subject || "");
  const [visibility, setVisibility] = useState(
    editGame?.visibility || (cloneFrom ? "private" : "public")
  );
  const [rows, setRows] = useState(() => {
    const sourceItems = editGame?.items || cloneFrom?.items;
    return sourceItems?.length
      ? sourceItems.map((it) => newRow(it.term, it.definition))
      : [newRow(), newRow(), newRow()];
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");

  function handleBulkApply() {
    const parsed = bulkText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const sep = line.includes("|") ? "|" : line.includes("\t") ? "\t" : ",";
        const [term, ...rest] = line.split(sep);
        return newRow((term || "").trim(), rest.join(sep).trim());
      })
      .filter((r) => r.term && r.definition);

    if (parsed.length) {
      setRows(parsed);
      setBulkText("");
      setBulkOpen(false);
    }
  }

  function updateRow(id, field, value) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  }

  function addRow() {
    setRows((prev) => [...prev, newRow()]);
  }

  function removeRow(id) {
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const validRows = rows.filter((r) => r.term.trim() && r.definition.trim());
    if (!title.trim()) {
      setError("Give your game a title.");
      return;
    }
    if (validRows.length < 2) {
      setError("Add at least 2 complete term/definition pairs.");
      return;
    }
    if (!isFirebaseConfigured) {
      setError("Connect Firebase to save games.");
      return;
    }

    setSaving(true);
    try {
      const items = validRows.map((r, i) => ({
        id: `item-${i}`,
        term: r.term.trim(),
        definition: r.definition.trim(),
      }));

      if (editGame) {
        // Editing an existing game the current user owns - update both
        // docs in place rather than creating new ones.
        await updateDoc(doc(db, "contentSets", editGame.contentSetId), {
          title: title.trim(),
          items,
        });
        await updateDoc(doc(db, "games", editGame.gameId), {
          title: title.trim(),
          subject: subject.trim(),
          visibility,
          itemCount: items.length,
        });
      } else {
        const contentSetRef = await addDoc(collection(db, "contentSets"), {
          title: title.trim(),
          items,
          createdBy: user.uid,
          sourceSetId: cloneFrom?.sourceSetId || null,
          createdAt: serverTimestamp(),
        });

        await addDoc(collection(db, "games"), {
          title: title.trim(),
          subject: subject.trim(),
          visibility,
          templateType: "matching",
          contentSetId: contentSetRef.id,
          itemCount: items.length,
          createdBy: user.uid,
          createdByName: user.displayName,
          sourceSetId: cloneFrom?.sourceSetId || null,
          createdAt: serverTimestamp(),
        });
      }

      navigate("/teacher/games");
    } catch (err) {
      setError(err.message || "Couldn't save that game - try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="game-builder-scene">
      <div className="game-builder-card">
        <Link to="/teacher/games" className="game-builder-card__back">
          ← Back to game library
        </Link>
        <h1>
          {editGame ? "Edit Game" : cloneFrom ? "Copy & Edit Game" : "New Matching Pairs Game"}
        </h1>
        <p className="game-builder-card__sub">
          Add terms and their matching definitions. Students will tap to
          match each pair.
        </p>

        {!isFirebaseConfigured && (
          <p className="game-builder-card__demo-note">
            Demo mode — Firebase isn't connected yet, so this can't actually
            be saved.
          </p>
        )}

        <form onSubmit={handleSubmit} className="game-builder-card__form">
          <label className="game-builder-field">
            <span>Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label className="game-builder-field">
            <span>Subject / tag (optional)</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Unit 4 Vocabulary"
            />
          </label>

          <div className="game-builder-visibility">
            <span>Who can find this in the game library?</span>
            <div className="game-builder-visibility__options">
              <label>
                <input
                  type="radio"
                  name="visibility"
                  checked={visibility === "public"}
                  onChange={() => setVisibility("public")}
                />
                Public — any teacher can find and use it
              </label>
              <label>
                <input
                  type="radio"
                  name="visibility"
                  checked={visibility === "private"}
                  onChange={() => setVisibility("private")}
                />
                Private — only you can see and use it
              </label>
            </div>
          </div>

          <button
            type="button"
            className="game-builder-card__bulk-toggle"
            onClick={() => setBulkOpen((v) => !v)}
          >
            {bulkOpen ? "Hide paste box" : "Paste multiple pairs at once"}
          </button>

          {bulkOpen && (
            <div className="game-builder-bulk">
              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={"One pair per line, separated by | , or a tab:\nDog | A common pet that barks\nCat | A common pet that meows"}
                rows={5}
              />
              <button type="button" onClick={handleBulkApply}>
                Fill rows below from this text
              </button>
            </div>
          )}

          <div className="game-builder-rows">
            <div className="game-builder-rows__header">
              <span>Term</span>
              <span>Definition</span>
              <span aria-hidden="true" />
            </div>
            {rows.map((row) => (
              <div key={row.id} className="game-builder-row">
                <input
                  value={row.term}
                  onChange={(e) => updateRow(row.id, "term", e.target.value)}
                  placeholder="e.g. Curious"
                />
                <input
                  value={row.definition}
                  onChange={(e) => updateRow(row.id, "definition", e.target.value)}
                  placeholder="e.g. Wanting to learn more"
                />
                <button
                  type="button"
                  className="game-builder-row__remove"
                  onClick={() => removeRow(row.id)}
                  aria-label="Remove row"
                  disabled={rows.length <= 1}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <button type="button" className="game-builder-card__add-row" onClick={addRow}>
            + Add another pair
          </button>

          {error && <p className="game-builder-card__error">{error}</p>}

          <button type="submit" className="game-builder-card__submit" disabled={saving}>
            {saving ? "Saving…" : editGame ? "Save changes" : "Save game"}
          </button>
        </form>
      </div>
    </div>
  );
}
