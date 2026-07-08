import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase";

// scope: { type: "public" } for the shared shop, or { type: "mine", uid }
// for a teacher's own games (public + private). Client-side search/filter
// on top of either of these is fine at this scale - Firestore doesn't do
// full-text search natively, and neither list is going to be huge yet.
export function useGamesLibrary(scope = { type: "public" }) {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!isFirebaseConfigured) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const constraints =
        scope.type === "mine"
          ? [where("createdBy", "==", scope.uid)]
          : [where("visibility", "==", "public")];
      const q = query(collection(db, "games"), ...constraints, orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      if (cancelled) return;
      setGames(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [scope.type, scope.uid]);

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
