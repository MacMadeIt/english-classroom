import { useState } from "react";
import Modal from "../Modal";
import { useGamesLibrary } from "../../hooks/useGamesLibrary";
import "./GamePickerModal.css";

export default function GamePickerModal({ onSelect, onClose }) {
  const { games, loading } = useGamesLibrary();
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
          {filtered.map((g) => (
            <li key={g.id} className="game-picker__item">
              <div>
                <p className="game-picker__title">{g.title}</p>
                <p className="game-picker__meta">
                  {g.subject && <span>{g.subject} · </span>}
                  {g.itemCount} pairs
                </p>
              </div>
              <button type="button" onClick={() => onSelect(g)}>
                Select
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
