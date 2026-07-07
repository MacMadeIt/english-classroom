import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase";

// Board items (text boxes / images a teacher has placed directly on a
// scene) are purely teacher-created - unlike hotspots there's no
// placeholder fallback, an empty board is the correct default state.
export function useLiveBoardItems(classroomId, scene) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(Boolean(classroomId && isFirebaseConfigured));

  useEffect(() => {
    if (!classroomId || !isFirebaseConfigured) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const q = query(
      collection(db, `classrooms/${classroomId}/boardItems`),
      where("scene", "==", scene)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsubscribe;
  }, [classroomId, scene]);

  return { items, loading };
}
