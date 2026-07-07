import { useEffect, useMemo, useState } from "react";
import { fetchGameWithContentSet } from "../../hooks/useGamesLibrary";
import "./MatchingPairsPlayer.css";

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function MatchingPairsPlayer({ gameId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null); // tileId
  const [matchedItemIds, setMatchedItemIds] = useState(() => new Set());
  const [wrongTileIds, setWrongTileIds] = useState([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { contentSet } = await fetchGameWithContentSet(gameId);
        if (cancelled) return;
        setItems(contentSet.items || []);
      } catch (err) {
        if (!cancelled) setError(err.message || "Couldn't load this game.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  const tiles = useMemo(() => {
    const pairs = items.flatMap((item) => [
      { tileId: `${item.id}-term`, itemId: item.id, text: item.term },
      { tileId: `${item.id}-definition`, itemId: item.id, text: item.definition },
    ]);
    return shuffle(pairs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const isComplete = items.length > 0 && matchedItemIds.size === items.length;

  function handleTileClick(tile) {
    if (matchedItemIds.has(tile.itemId)) return;
    if (wrongTileIds.length) return; // wait out the brief wrong-flash

    if (!selected) {
      setSelected(tile.tileId);
      return;
    }
    if (selected === tile.tileId) {
      setSelected(null);
      return;
    }

    const selectedTile = tiles.find((t) => t.tileId === selected);
    if (selectedTile.itemId === tile.itemId) {
      setMatchedItemIds((prev) => new Set(prev).add(tile.itemId));
      setSelected(null);
    } else {
      setWrongTileIds([selected, tile.tileId]);
      setTimeout(() => {
        setWrongTileIds([]);
        setSelected(null);
      }, 500);
    }
  }

  if (loading) return <p className="matching-pairs__status">Loading game…</p>;
  if (error) return <p className="matching-pairs__status matching-pairs__status--error">{error}</p>;

  return (
    <div className="matching-pairs">
      {isComplete ? (
        <p className="matching-pairs__complete">🎉 Great job — all matched!</p>
      ) : (
        <div className="matching-pairs__grid">
          {tiles.map((tile) => {
            const isMatched = matchedItemIds.has(tile.itemId);
            const isSelected = selected === tile.tileId;
            const isWrong = wrongTileIds.includes(tile.tileId);
            return (
              <button
                key={tile.tileId}
                type="button"
                className={`matching-pairs__tile${isMatched ? " matching-pairs__tile--matched" : ""}${
                  isSelected ? " matching-pairs__tile--selected" : ""
                }${isWrong ? " matching-pairs__tile--wrong" : ""}`}
                onClick={() => handleTileClick(tile)}
                disabled={isMatched}
              >
                {tile.text}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
