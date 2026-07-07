import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getDoc, doc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../../firebase";
import { useGamesLibrary } from "../../hooks/useGamesLibrary";
import Modal from "../../components/Modal";
import MatchingPairsPlayer from "../../components/games/MatchingPairsPlayer";
import "./GameLibraryScene.css";

export default function GameLibraryScene() {
  const { games, loading } = useGamesLibrary();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [previewGame, setPreviewGame] = useState(null);
  const [cloningId, setCloningId] = useState(null);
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
      navigate("/teacher/games/new", {
        state: {
          cloneFrom: {
            title: game.title,
            subject: game.subject,
            items: contentSet.items || [],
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

  return (
    <div className="game-library-scene">
      <div className="game-library-card">
        <Link to="/settings" className="game-library-card__back">
          ← Back to settings
        </Link>
        <div className="game-library-card__header">
          <h1>Game Library</h1>
          <button
            className="game-library-card__new"
            onClick={() => navigate("/teacher/games/new")}
          >
            + New game
          </button>
        </div>
        <p className="game-library-card__sub">
          Browse Matching Pairs games made by any teacher using the app. Play
          one to preview it, or copy & edit to make your own version.
        </p>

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
              ? "No games yet — create the first one!"
              : "No games match your search."}
          </p>
        ) : (
          <ul className="game-library-list">
            {filtered.map((g) => (
              <li key={g.id} className="game-library-list__item">
                <div>
                  <p className="game-library-list__title">{g.title}</p>
                  <p className="game-library-list__meta">
                    {g.subject && <span>{g.subject} · </span>}
                    {g.itemCount} pairs · by {g.createdByName || "a teacher"}
                  </p>
                </div>
                <div className="game-library-list__actions">
                  <button onClick={() => setPreviewGame(g)}>Preview</button>
                  <button
                    onClick={() => handleCloneAndEdit(g)}
                    disabled={cloningId === g.id}
                  >
                    {cloningId === g.id ? "…" : "Copy & edit"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {previewGame && (
        <Modal title={previewGame.title} onClose={() => setPreviewGame(null)}>
          <MatchingPairsPlayer gameId={previewGame.id} />
        </Modal>
      )}
    </div>
  );
}
