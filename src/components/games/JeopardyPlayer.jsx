import { useEffect, useState } from "react";
import { fetchGameWithContentSet } from "../../hooks/useGamesLibrary";
import "./JeopardyPlayer.css";

export default function JeopardyPlayer({ gameId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState([]);
  const [usedKeys, setUsedKeys] = useState(() => new Set());
  const [activeClue, setActiveClue] = useState(null); // { key, value, question, answer }
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { contentSet } = await fetchGameWithContentSet(gameId);
        if (cancelled) return;
        setCategories(contentSet.categories || []);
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

  const allValues = [...new Set(categories.flatMap((c) => c.clues.map((cl) => cl.value)))].sort(
    (a, b) => a - b
  );
  const totalClues = categories.reduce((sum, c) => sum + c.clues.length, 0);
  const isComplete = totalClues > 0 && usedKeys.size === totalClues;

  function openClue(catIndex, clue) {
    const key = `${catIndex}-${clue.value}`;
    if (usedKeys.has(key)) return;
    setActiveClue({ key, value: clue.value, question: clue.question, answer: clue.answer });
    setShowAnswer(false);
  }

  function closeClue() {
    if (activeClue) {
      setUsedKeys((prev) => new Set(prev).add(activeClue.key));
    }
    setActiveClue(null);
    setShowAnswer(false);
  }

  if (loading) return <p className="jeopardy-player__status">Loading game…</p>;
  if (error)
    return <p className="jeopardy-player__status jeopardy-player__status--error">{error}</p>;

  if (activeClue) {
    return (
      <div className="jeopardy-player__clue">
        <p className="jeopardy-player__clue-value">{activeClue.value} points</p>
        <p className="jeopardy-player__clue-question">{activeClue.question}</p>
        {showAnswer ? (
          <>
            <p className="jeopardy-player__clue-answer">{activeClue.answer}</p>
            <button type="button" onClick={closeClue}>
              Back to board
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setShowAnswer(true)}>
            Show answer
          </button>
        )}
      </div>
    );
  }

  if (isComplete) {
    return <p className="jeopardy-player__complete">🎉 All questions answered!</p>;
  }

  return (
    <div className="jeopardy-player">
      <div
        className="jeopardy-player__board"
        style={{ gridTemplateColumns: `repeat(${categories.length}, 1fr)` }}
      >
        {categories.map((cat, catIndex) => (
          <div key={catIndex} className="jeopardy-player__category">
            <div className="jeopardy-player__category-name">{cat.name}</div>
            {allValues.map((value) => {
              const clue = cat.clues.find((cl) => cl.value === value);
              if (!clue) {
                return <div key={value} className="jeopardy-player__cell jeopardy-player__cell--empty" />;
              }
              const key = `${catIndex}-${value}`;
              const used = usedKeys.has(key);
              return (
                <button
                  key={value}
                  type="button"
                  className={`jeopardy-player__cell${used ? " jeopardy-player__cell--used" : ""}`}
                  onClick={() => openClue(catIndex, clue)}
                  disabled={used}
                >
                  {used ? "" : value}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
