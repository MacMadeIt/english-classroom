import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../firebase";

// Zones are global (one set per scene, shared by every classroom) since
// every classroom currently uses the same background images - see the
// note in firestore.rules. { id, x, y, width, height } are all
// percentages of the scene surface, same coordinate system as hotspots.
export function useSceneZones(scene) {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(Boolean(isFirebaseConfigured));

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = onSnapshot(
      doc(db, "sceneZones", scene),
      (snap) => {
        setZones(snap.exists() ? snap.data().zones || [] : []);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsubscribe;
  }, [scene]);

  async function saveZones(nextZones) {
    if (!isFirebaseConfigured) return;
    await setDoc(doc(db, "sceneZones", scene), { zones: nextZones });
  }

  return { zones, loading, saveZones };
}
