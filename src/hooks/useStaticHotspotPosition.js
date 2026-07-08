import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase";

// Global position for a static/decorative hotspot (like the back-wall
// Computer) - one doc per hotspot, shared by every classroom, same
// reasoning as sceneZones. Falls back to the given default until a site
// admin repositions it (or if Firebase isn't configured yet).
export function useStaticHotspotPosition(hotspotId, fallback) {
  const [position, setPosition] = useState(fallback);
  const [loading, setLoading] = useState(Boolean(isFirebaseConfigured));

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    const unsubscribe = onSnapshot(
      doc(db, "staticHotspots", hotspotId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setPosition({ x: data.x, y: data.y });
        }
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsubscribe;
  }, [hotspotId]);

  async function savePosition(x, y) {
    if (!isFirebaseConfigured) return;
    await setDoc(doc(db, "staticHotspots", hotspotId), { x, y });
  }

  return { position, loading, savePosition };
}
