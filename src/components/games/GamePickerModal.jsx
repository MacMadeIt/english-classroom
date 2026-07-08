import { useMemo, useState } from "react";
import Modal from "../Modal";
import { useAuth } from "../../context/AuthContext";
import { useGamesLibrary } from "../../hooks/useGamesLibrary";
import "./GamePickerModal.css";

const TEMPLATE_LABELS = {
  matching: "Matching Pairs",
  jeopardy: "Jeopardy",
};

export default function GamePickerModal({ onSelect, onClose }) {
  const { user } = useAuth();
  // A teacher should be able to attach their own private games too, not
  // just public ones - merge both lists (public shop + their own),
  // deduping in case one of their own games is also public.
  const { games: publicGames, loading: loadingPublic } = useGamesLibrary({ type: "public" });
  const { games: myGames, loading: loadingMine } = useGamesLibrary({ type: "mine", uid: user?.uid });
  const loading = loadingPublic || loadingMine;

  const games = useMemo(() => {
    const byId = new Map();
    for (const g of [...publicGames, ...myGames]) byId.set(g.id, g);
    return [...byId.values()].sort(
      (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
    );
  }, [publicGames, myGames]);

  const [search, setSearch] = useState("");

  const filtered = games.filter((g) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return g.title?.toLowerCase().includes(term) || g.subject?.toLowerCase().includes(term);
  });

  return (
    <Modal title="Choose a game" onClose={onClose}>
      <input
        className="game-picker__search"
        placeholder="Search games…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        autoFocus
      />
      {loading ? (
        <p className="game-picker__empty">Loading…</p>
      ) : filtered.length === 0 ? (
        <p className="game-picker__empty">No games found.</p>
      ) : (
        <ul className="game-picker__list">
          {filtered.map((g) => {
            const templateType = g.templateType || "matching";
            const countLabel =
              templateType === "jeopardy"
                ? `${g.categoryCount ?? "?"} categories`
                : `${g.itemCount ?? "?"} pairs`;
            return (
              <li key={g.id} className="game-picker__item">
                <div>
                  <p className="game-picker__title">
                    {g.title}
                    <span className="game-picker__badge">
                      {TEMPLATE_LABELS[templateType] || templateType}
                    </span>
                  </p>
                  <p className="game-picker__meta">
                    {g.subject && <span>{g.subject} · </span>}
                    {countLabel}
                  </p>
                </div>
                <button type="button" onClick={() => onSelect(g)}>
                  Select
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
