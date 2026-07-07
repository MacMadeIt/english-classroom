import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase";
import { hotspots as placeholderHotspots } from "../data/classroomContent";

// Real classrooms start with zero hotspots - a teacher has to add them.
// Until a classroomId is available (demo mode, or a student/teacher who
// hasn't set an active classroom yet), fall back to the placeholder
// content so there's still something to look at and test navigation with.
export function useLiveHotspots(classroomId, scene) {
  const [hotspots, setHotspots] = useState(() => placeholderHotspots[scene] || []);
  const [loading, setLoading] = useState(Boolean(classroomId && isFirebaseConfigured));

  useEffect(() => {
    if (!classroomId || !isFirebaseConfigured) {
      setHotspots(placeholderHotspots[scene] || []);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, `classrooms/${classroomId}/hotspots`),
      where("scene", "==", scene)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setHotspots(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );

    return unsubscribe;
  }, [classroomId, scene]);

  return { hotspots, loading };
}
