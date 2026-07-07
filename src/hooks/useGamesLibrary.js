import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase";

// All games in the shared library, newest first. Client-side search/filter
// on top of this is fine at this scale - Firestore doesn't do full-text
// search natively, and a teacher-facing library isn't going to have
// enough entries yet to need anything fancier.
export function useGamesLibrary() {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!isFirebaseConfigured) {
        setLoading(false);
        return;
      }
      const q = query(collection(db, "games"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      if (cancelled) return;
      setGames(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { games, loading };
}

// A game plus its content set, for actually playing it.
export async function fetchGameWithContentSet(gameId) {
  const gameSnap = await getDoc(doc(db, "games", gameId));
  if (!gameSnap.exists()) throw new Error("That game couldn't be found.");
  const game = { id: gameSnap.id, ...gameSnap.data() };

  const setSnap = await getDoc(doc(db, "contentSets", game.contentSetId));
  if (!setSnap.exists()) throw new Error("That game's content couldn't be found.");
  const contentSet = { id: setSnap.id, ...setSnap.data() };

  return { game, contentSet };
}
