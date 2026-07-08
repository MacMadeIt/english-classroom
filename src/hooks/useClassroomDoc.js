import { useEffect, useState } from "react";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase";

export function useClassroomDoc(classroomId) {
  const [classroom, setClassroom] = useState(null);
  const [loading, setLoading] = useState(Boolean(classroomId));

  useEffect(() => {
    if (!classroomId || !isFirebaseConfigured) {
      setClassroom(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = onSnapshot(
      doc(db, "classrooms", classroomId),
      (snap) => {
        setClassroom(snap.exists() ? { id: snap.id, ...snap.data() } : null);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsubscribe;
  }, [classroomId]);

  async function toggleHiddenStaticHotspot(hotspotId) {
    if (!classroomId || !isFirebaseConfigured) return;
    const current = classroom?.hiddenStaticHotspots || [];
    const next = current.includes(hotspotId)
      ? current.filter((id) => id !== hotspotId)
      : [...current, hotspotId];
    await updateDoc(doc(db, "classrooms", classroomId), { hiddenStaticHotspots: next });
  }

  return { classroom, loading, toggleHiddenStaticHotspot };
}
