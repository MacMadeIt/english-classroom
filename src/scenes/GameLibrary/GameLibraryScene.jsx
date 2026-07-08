import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { deleteDoc, doc, getDoc } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import { db, isFirebaseConfigured } from "../../firebase";
import { useGamesLibrary } from "../../hooks/useGamesLibrary";
import Modal from "../../components/Modal";
import GamePlayer from "../../components/games/GamePlayer";
import "./GameLibraryScene.css";

const TEMPLATE_LABELS = {
  matching: "Matching Pairs",
  jeopardy: "Jeopardy",
};

const BUILDER_ROUTE = {
  matching: "/teacher/games/new",
  jeopardy: "/teacher/games/new/jeopardy",
};

export default function GameLibraryScene() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("mine"); // "shop" | "mine"
  const scope = tab === "mine" ? { type: "mine", uid: user?.uid } : { type: "public" };
  const { games, loading } = useGamesLibrary(scope);

  const [search, setSearch] = useState("");
  const [previewGame, setPreviewGame] = useState(null);
  const [cloningId, setCloningId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [error, setError] = useState("");

  const filtered = games.filter((g) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return (
      g.title?.toLowerCase().includes(term) ||
      g.subject?.toLowerCase().includes(term) ||
      g.createdByName?.toLowerCase().includes(term)
    );
  });

  async function handleCloneAndEdit(game) {
    setCloningId(game.id);
    setError("");
    try {
      const setSnap = await getDoc(doc(db, "contentSets", game.contentSetId));
      if (!setSnap.exists()) throw new Error("That game's content couldn't be found.");
      const contentSet = setSnap.data();
      const templateType = game.templateType || "matching";
      navigate(BUILDER_ROUTE[templateType] || BUILDER_ROUTE.matching, {
        state: {
          cloneFrom: {
            title: game.title,
            subject: game.subject,
            items: contentSet.items || [],
            categories: contentSet.categories || [],
            sourceSetId: game.contentSetId,
          },
        },
      });
    } catch (err) {
      setError(err.message || "Couldn't copy that game - try again.");
    } finally {
      setCloningId(null);
    }
  }

  async function handleEdit(game) {
    setError("");
    try {
      const setSnap = await getDoc(doc(db, "contentSets", game.contentSetId));
      if (!setSnap.exists()) throw new Error("That game's content couldn't be found.");
      const contentSet = setSnap.data();
      const templateType = game.templateType || "matching";
      navigate(BUILDER_ROUTE[templateType] || BUILDER_ROUTE.matching, {
        state: {
          editGame: {
            gameId: game.id,
            contentSetId: game.contentSetId,
            title: game.title,
            subject: game.subject,
            visibility: game.visibility || "public",
            items: contentSet.items || [],
            categories: contentSet.categories || [],
          },
        },
      });
    } catch (err) {
      setError(err.message || "Couldn't open that game for editing - try again.");
    }
  }

  async function handleDelete(game) {
    setDeletingId(game.id);
    setError("");
    try {
      await deleteDoc(doc(db, "games", game.id));
      await deleteDoc(doc(db, "contentSets", game.contentSetId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.message || "Couldn't delete that game - try again.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="game-library-scene">
      <div className="game-library-card">
        <Link to="/settings" className="game-library-card__back">
          ← Back to settings
        </Link>
        <div className="game-library-card__header">
          <h1>Game Library</h1>
          <div className="game-library-card__new-group">
            <button className="game-library-card__new" onClick={() => navigate("/teacher/games/new")}>
              + Matching Pairs
            </button>
            <button
              className="game-library-card__new"
              onClick={() => navigate("/teacher/games/new/jeopardy")}
            >
              + Jeopardy
            </button>
          </div>
        </div>
        <p className="game-library-card__sub">
          {tab === "shop"
            ? "Public games made by any teacher. Play one to preview it, or copy & edit to make your own version."
            : "Every game you've made, public and private. Edit or delete anytime."}
        </p>

        <div className="game-library-tabs">
          <button
            className={tab === "shop" ? "game-library-tabs__btn--active" : ""}
            onClick={() => setTab("shop")}
          >
            Shop
          </button>
          <button
            className={tab === "mine" ? "game-library-tabs__btn--active" : ""}
            onClick={() => setTab("mine")}
          >
            My Games
          </button>
        </div>

        {!isFirebaseConfigured && (
          <p className="game-library-card__demo-note">
            Demo mode — Firebase isn't connected yet, so the library is
            empty here.
          </p>
        )}

        <input
          className="game-library-card__search"
          placeholder="Search by title, subject, or teacher…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {error && <p className="game-library-card__error">{error}</p>}

        {loading ? (
          <p className="game-library-card__empty">Loading games…</p>
        ) : filtered.length === 0 ? (
          <p className="game-library-card__empty">
            {games.length === 0
              ? tab === "mine"
                ? "You haven't made any games yet — create your first one above."
                : "No public games yet — be the first!"
              : "No games match your search."}
          </p>
        ) : (
          <ul className="game-library-list">
            {filtered.map((g) => {
              const isMine = g.createdBy === user?.uid;
              const templateType = g.templateType || "matching";
              const countLabel =
                templateType === "jeopardy"
                  ? `${g.categoryCount ?? "?"} categories`
                  : `${g.itemCount ?? "?"} pairs`;
              return (
                <li key={g.id} className="game-library-list__item">
                  <div>
                    <p className="game-library-list__title">
                      {g.title}
                      <span className="game-library-list__badge game-library-list__badge--template">
                        {TEMPLATE_LABELS[templateType] || templateType}
                      </span>
                      {tab === "mine" && (
                        <span
                          className={`game-library-list__badge game-library-list__badge--${g.visibility || "public"}`}
                        >
                          {g.visibility || "public"}
                        </span>
                      )}
                    </p>
                    <p className="game-library-list__meta">
                      {g.subject && <span>{g.subject} · </span>}
                      {countLabel}
                      {tab === "shop" && <span> · by {g.createdByName || "a teacher"}</span>}
                    </p>
                  </div>
                  <div className="game-library-list__actions">
                    <button onClick={() => setPreviewGame(g)}>Preview</button>
                    {isMine ? (
                      <>
                        <button onClick={() => handleEdit(g)}>Edit</button>
                        {confirmDeleteId === g.id ? (
                          <>
                            <span className="game-library-list__confirm">Delete for good?</span>
                            <button
                              className="game-library-list__danger"
                              onClick={() => handleDelete(g)}
                              disabled={deletingId === g.id}
                            >
                              {deletingId === g.id ? "…" : "Yes, delete"}
                            </button>
                            <button onClick={() => setConfirmDeleteId(null)}>Cancel</button>
                          </>
                        ) : (
                          <button
                            className="game-library-list__danger"
                            onClick={() => setConfirmDeleteId(g.id)}
                          >
                            Delete
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        onClick={() => handleCloneAndEdit(g)}
                        disabled={cloningId === g.id}
                      >
                        {cloningId === g.id ? "…" : "Copy & edit"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {previewGame && (
        <Modal title={previewGame.title} onClose={() => setPreviewGame(null)}>
          <GamePlayer gameId={previewGame.id} />
        </Modal>
      )}
    </div>
  );
}
