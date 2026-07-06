import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase";

const AuthContext = createContext(null);

// Parents don't get a separate login. A parent sits down at their child's
// already-logged-in account, opens Settings, and flips "Parent View" on.
// That's a per-session unlock (confirmed by a PIN the parent sets once),
// not a separate identity — so it lives here as UI state, not as its own
// auth role.
const PARENT_MODE_SESSION_KEY = "englishClassroom.parentModeUnlocked";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { uid, displayName, role, parentPin }
  const [loading, setLoading] = useState(true);
  const [parentModeUnlocked, setParentModeUnlocked] = useState(
    () => sessionStorage.getItem(PARENT_MODE_SESSION_KEY) === "true"
  );

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // Demo mode: no Firebase project connected yet. Let the rest of the
      // app be built and clicked through without real auth.
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      const snap = await getDoc(doc(db, "users", firebaseUser.uid));
      const profile = snap.exists() ? snap.data() : {};
      setUser({
        uid: firebaseUser.uid,
        displayName: profile.displayName || firebaseUser.email,
        role: profile.role || "student", // "student" | "teacher"
        parentPinSet: Boolean(profile.parentPinHash),
        classroomId: profile.classroomId || "demo-classroom",
      });
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  async function login(email, password) {
    if (!isFirebaseConfigured) {
      // Demo login so scenes/navigation can be built and tested before
      // Firebase keys exist.
      const role = email.includes("teacher") ? "teacher" : "student";
      setUser({
        uid: "demo-user",
        displayName: email.split("@")[0] || "Student",
        role,
        parentPinSet: true,
        classroomId: "demo-classroom",
      });
      return;
    }
    await signInWithEmailAndPassword(auth, email, password);
  }

  async function logout() {
    sessionStorage.removeItem(PARENT_MODE_SESSION_KEY);
    setParentModeUnlocked(false);
    if (isFirebaseConfigured) await signOut(auth);
    else setUser(null);
  }

  // Sets or updates the PIN a parent will use to unlock Parent View.
  // Stored as a hash server-side in the real implementation; kept simple
  // here since PIN hashing needs a backend call (Cloud Function) to be
  // done safely.
  async function setParentPin(pin) {
    if (!isFirebaseConfigured || !user) return;
    await updateDoc(doc(db, "users", user.uid), { parentPinHash: pin });
    setUser((u) => ({ ...u, parentPinSet: true }));
  }

  function unlockParentMode() {
    sessionStorage.setItem(PARENT_MODE_SESSION_KEY, "true");
    setParentModeUnlocked(true);
  }

  function exitParentMode() {
    sessionStorage.removeItem(PARENT_MODE_SESSION_KEY);
    setParentModeUnlocked(false);
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      isFirebaseConfigured,
      login,
      logout,
      setParentPin,
      parentModeUnlocked,
      unlockParentMode,
      exitParentMode,
    }),
    [user, loading, parentModeUnlocked]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
