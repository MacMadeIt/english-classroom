import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { addDoc, collection, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import { db, isFirebaseConfigured } from "../../firebase";
import "./JeopardyBuilderScene.css";

const POINT_VALUES = [100, 200, 300, 400, 500];

let catIdCounter = 0;
function newCategory(name = "", clues) {
  catIdCounter += 1;
  return {
    id: `cat-${catIdCounter}`,
    name,
    clues: clues?.length
      ? POINT_VALUES.map((value) => clues.find((c) => c.value === value) || { value, question: "", answer: "" })
      : POINT_VALUES.map((value) => ({ value, question: "", answer: "" })),
  };
}

export default function JeopardyBuilderScene() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const cloneFrom = location.state?.cloneFrom || null;
  const editGame = location.state?.editGame || null;

  const [title, setTitle] = useState(
    editGame ? editGame.title : cloneFrom ? `Copy of ${cloneFrom.title}` : ""
  );
  const [subject, setSubject] = useState(editGame?.subject || cloneFrom?.subject || "");
  const [visibility, setVisibility] = useState(
    editGame?.visibility || (cloneFrom ? "private" : "public")
  );
  const [categories, setCategories] = useState(() => {
    const source = editGame?.categories || cloneFrom?.categories;
    return source?.length
      ? source.map((c) => newCategory(c.name, c.clues))
      : [newCategory(), newCategory(), newCategory()];
  });
  const [openCategoryId, setOpenCategoryId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateCategoryName(id, name) {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)));
  }

  function updateClue(catId, value, field, text) {
    setCategories((prev) =>
      prev.map((c) =>
        c.id === catId
          ? { ...c, clues: c.clues.map((cl) => (cl.value === value ? { ...cl, [field]: text } : cl)) }
          : c
      )
    );
  }

  function addCategory() {
    setCategories((prev) => [...prev, newCategory()]);
  }

  function removeCategory(id) {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Give your game a title.");
      return;
    }
    const validCategories = categories
      .map((c) => ({
        name: c.name.trim(),
        clues: c.clues
          .filter((cl) => cl.question.trim() && cl.answer.trim())
          .map((cl) => ({ value: cl.value, question: cl.question.trim(), answer: cl.answer.trim() })),
      }))
      .filter((c) => c.name && c.clues.length > 0);

    if (validCategories.length < 2) {
      setError("Add at least 2 categories, each with at least one complete question and answer.");
      return;
    }
    if (!isFirebaseConfigured) {
      setError("Connect Firebase to save games.");
      return;
    }

    setSaving(true);
    try {
      if (editGame) {
        await updateDoc(doc(db, "contentSets", editGame.contentSetId), {
          title: title.trim(),
          categories: validCategories,
        });
        await updateDoc(doc(db, "games", editGame.gameId), {
          title: title.trim(),
          subject: subject.trim(),
          visibility,
          categoryCount: validCategories.length,
        });
      } else {
        const contentSetRef = await addDoc(collection(db, "contentSets"), {
          title: title.trim(),
          categories: validCategories,
          createdBy: user.uid,
          sourceSetId: cloneFrom?.sourceSetId || null,
          createdAt: serverTimestamp(),
        });

        await addDoc(collection(db, "games"), {
          title: title.trim(),
          subject: subject.trim(),
          visibility,
          templateType: "jeopardy",
          contentSetId: contentSetRef.id,
          categoryCount: validCategories.length,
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
    <div className="jeopardy-builder-scene">
      <div className="jeopardy-builder-card">
        <Link to="/teacher/games" className="jeopardy-builder-card__back">
          ← Back to game library
        </Link>
        <h1>
          {editGame ? "Edit Jeopardy Game" : cloneFrom ? "Copy & Edit Jeopardy Game" : "New Jeopardy Game"}
        </h1>
        <p className="jeopardy-builder-card__sub">
          Add categories, each with questions worth 100-500 points. Students
          pick a category and point value, then try to answer.
        </p>

        {!isFirebaseConfigured && (
          <p className="jeopardy-builder-card__demo-note">
            Demo mode — Firebase isn't connected yet, so this can't actually
            be saved.
          </p>
        )}

        <form onSubmit={handleSubmit} className="jeopardy-builder-card__form">
          <label className="jeopardy-builder-field">
            <span>Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label className="jeopardy-builder-field">
            <span>Subject / tag (optional)</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Unit 4 Review"
            />
          </label>

          <div className="jeopardy-builder-visibility">
            <span>Who can find this in the game library?</span>
            <div className="jeopardy-builder-visibility__options">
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

          <div className="jeopardy-builder-categories">
            {categories.map((cat) => (
              <div key={cat.id} className="jeopardy-builder-category">
                <div className="jeopardy-builder-category__header">
                  <input
                    className="jeopardy-builder-category__name"
                    value={cat.name}
                    onChange={(e) => updateCategoryName(cat.id, e.target.value)}
                    placeholder="Category name (e.g. Animals)"
                  />
                  <button
                    type="button"
                    onClick={() => setOpenCategoryId(openCategoryId === cat.id ? null : cat.id)}
                  >
                    {openCategoryId === cat.id ? "Hide" : "Edit questions"}
                  </button>
                  <button
                    type="button"
                    className="jeopardy-builder-category__remove"
                    onClick={() => removeCategory(cat.id)}
                    disabled={categories.length <= 1}
                    aria-label="Remove category"
                  >
                    ×
                  </button>
                </div>

                {openCategoryId === cat.id && (
                  <div className="jeopardy-builder-clues">
                    {cat.clues.map((clue) => (
                      <div key={clue.value} className="jeopardy-builder-clue">
                        <span className="jeopardy-builder-clue__value">{clue.value}</span>
                        <input
                          placeholder="Question / clue"
                          value={clue.question}
                          onChange={(e) => updateClue(cat.id, clue.value, "question", e.target.value)}
                        />
                        <input
                          placeholder="Answer"
                          value={clue.answer}
                          onChange={(e) => updateClue(cat.id, clue.value, "answer", e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button type="button" className="jeopardy-builder-card__add-category" onClick={addCategory}>
            + Add another category
          </button>

          {error && <p className="jeopardy-builder-card__error">{error}</p>}

          <button type="submit" className="jeopardy-builder-card__submit" disabled={saving}>
            {saving ? "Saving…" : editGame ? "Save changes" : "Save game"}
          </button>
        </form>
      </div>
    </div>
  );
}
