import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebase";
import MatchingPairsPlayer from "./MatchingPairsPlayer";
import JeopardyPlayer from "./JeopardyPlayer";

const PLAYERS = {
  matching: MatchingPairsPlayer,
  jeopardy: JeopardyPlayer,
};

export default function GamePlayer({ gameId }) {
  const [templateType, setTemplateType] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const snap = await getDoc(doc(db, "games", gameId));
        if (cancelled) return;
        if (!snap.exists()) throw new Error("That game couldn't be found.");
        setTemplateType(snap.data().templateType || "matching");
      } catch (err) {
        if (!cancelled) setError(err.message || "Couldn't load this game.");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  if (error) return <p className="classroom-scene__placeholder-note">{error}</p>;
  if (!templateType) return <p>Loading…</p>;

  const Player = PLAYERS[templateType] || MatchingPairsPlayer;
  return <Player gameId={gameId} />;
}
