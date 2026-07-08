import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { auth, db, functions, isFirebaseConfigured } from "../firebase";

const AuthContext = createContext(null);

// Parents don't get a separate login. A parent sits down at their child's
// already-logged-in account, opens Settings, and flips "Parent View" on.
// That's a per-session unlock (confirmed by a PIN the parent sets once),
// not a separate identity - so it lives here as UI state, not as its own
// auth role. The PIN itself is hashed and checked server-side (see
// functions/index.js) - the client never sees the hash or does the
// comparison itself.
const PARENT_MODE_SESSION_KEY = "englishClassroom.parentModeUnlocked";
const ACTIVE_CLASSROOM_SESSION_KEY = "englishClassroom.activeClassroomId";
const PREVIEW_ROLE_SESSION_KEY = "englishClassroom.previewRole";

function callFunction(name) {
  return async (data) => {
    if (!isFirebaseConfigured) {
      throw new Error("Connect Firebase to use this feature.");
    }
    const fn = httpsCallable(functions, name);
    const result = await fn(data);
    return result.data;
  };
}

const createClassroomFn = callFunction("createClassroom");
const regenerateClassCodeFn = callFunction("regenerateClassCode");
const joinClassroomByCodeFn = callFunction("joinClassroomByCode");
const createOrganizationFn = callFunction("createOrganization");
const createOrgInviteCodeFn = callFunction("createOrgInviteCode");
const redeemOrgInviteCodeFn = callFunction("redeemOrgInviteCode");
const reviewJoinRequestFn = callFunction("reviewJoinRequest");
const setParentPinFn = callFunction("setParentPin");
const verifyParentPinFn = callFunction("verifyParentPin");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { uid, displayName, role, parentPinSet, classroomIds, orgId }
  const [loading, setLoading] = useState(true);
  const [parentModeUnlocked, setParentModeUnlocked] = useState(
    () => sessionStorage.getItem(PARENT_MODE_SESSION_KEY) === "true"
  );
  const [activeClassroomId, setActiveClassroomIdState] = useState(
    () => sessionStorage.getItem(ACTIVE_CLASSROOM_SESSION_KEY) || null
  );
  // "Preview mode" - lets a site-admin account see the app as another role
  // would, without touching their real role in Firestore at all. This is
  // a client-side UI convenience for testing, not a security boundary -
  // the account's actual permissions never change, so nothing it unlocks
  // here bypasses any server-side rule.
  const [previewRole, setPreviewRoleState] = useState(
    () => sessionStorage.getItem(PREVIEW_ROLE_SESSION_KEY) || null
  );

  const startPreview = useCallback(
    (role) => {
      if (!user?.isSiteAdmin) return; // only ever available to the real site admin
      sessionStorage.setItem(PREVIEW_ROLE_SESSION_KEY, role);
      setPreviewRoleState(role);
    },
    [user]
  );

  const exitPreview = useCallback(() => {
    sessionStorage.removeItem(PREVIEW_ROLE_SESSION_KEY);
    setPreviewRoleState(null);
  }, []);

  function setActiveClassroomId(id) {
    if (id) sessionStorage.setItem(ACTIVE_CLASSROOM_SESSION_KEY, id);
    else sessionStorage.removeItem(ACTIVE_CLASSROOM_SESSION_KEY);
    setActiveClassroomIdState(id);
  }

  // Students usually only have one class - default to it automatically
  // rather than making them pick. Teachers/school admins choose explicitly
  // from "My Classes" since they may own several.
  useEffect(() => {
    if (
      user?.role === "student" &&
      !activeClassroomId &&
      user.classroomIds?.length
    ) {
      setActiveClassroomId(user.classroomIds[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.classroomIds, user?.role]);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // Demo mode: no Firebase project connected yet. Lets the rest of the
      // app be built and clicked through without a real backend.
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
        role: profile.role || "student", // "student" | "teacher" | "school_admin" | "site_admin"
        parentPinSet: Boolean(profile.parentPinHash),
        classroomIds: profile.classroomIds || [],
        orgId: profile.orgId || null,
        isSiteAdmin: Boolean(profile.isSiteAdmin),
      });
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  async function login(email, password) {
    if (!isFirebaseConfigured) {
      // Demo login so scenes/navigation can be built and tested before
      // Firebase keys exist. Role guessed from the email for convenience.
      const role = email.includes("school")
        ? "school_admin"
        : email.includes("teacher")
        ? "teacher"
        : "student";
      setUser({
        uid: "demo-user",
        displayName: email.split("@")[0] || "Student",
        role,
        parentPinSet: true,
        classroomIds: ["demo-classroom"],
        orgId: null,
        isSiteAdmin: email.includes("siteadmin"),
      });
      return;
    }
    await signInWithEmailAndPassword(auth, email, password);
  }

  // role: "student" | "teacher" | "school_admin"
  async function signUp({ email, password, displayName, role }) {
    if (!isFirebaseConfigured) {
      setUser({
        uid: "demo-user",
        displayName: displayName || email.split("@")[0],
        role,
        parentPinSet: false,
        classroomIds: role === "student" ? ["demo-classroom"] : [],
        orgId: null,
      });
      return;
    }
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    const profile = {
      role,
      displayName: displayName || email.split("@")[0],
      email,
      createdAt: serverTimestamp(),
    };
    if (role === "student") profile.classroomIds = [];
    await setDoc(doc(db, "users", credential.user.uid), profile);
    // onAuthStateChanged above picks up the new profile automatically.
  }

  async function logout() {
    sessionStorage.removeItem(PARENT_MODE_SESSION_KEY);
    sessionStorage.removeItem(ACTIVE_CLASSROOM_SESSION_KEY);
    sessionStorage.removeItem(PREVIEW_ROLE_SESSION_KEY);
    setParentModeUnlocked(false);
    setActiveClassroomIdState(null);
    setPreviewRoleState(null);
    if (isFirebaseConfigured) await signOut(auth);
    else setUser(null);
  }

  function unlockParentMode() {
    sessionStorage.setItem(PARENT_MODE_SESSION_KEY, "true");
    setParentModeUnlocked(true);
  }

  function exitParentMode() {
    sessionStorage.removeItem(PARENT_MODE_SESSION_KEY);
    setParentModeUnlocked(false);
  }

  async function setParentPin(pin) {
    if (!isFirebaseConfigured) {
      setUser((u) => ({ ...u, parentPinSet: true }));
      return;
    }
    await setParentPinFn({ pin });
    setUser((u) => ({ ...u, parentPinSet: true }));
  }

  async function verifyParentPin(pin) {
    if (!isFirebaseConfigured) return true; // demo mode: any PIN works
    const { valid } = await verifyParentPinFn({ pin });
    return valid;
  }

  // Cloud Functions write profile fields (orgId, classroomIds,
  // parentPinHash) via the Admin SDK, which doesn't trigger
  // onAuthStateChanged. Call this after such a function succeeds so the
  // cached user object reflects the change without a full re-login.
  async function refreshUserProfile() {
    if (!isFirebaseConfigured || !auth.currentUser) return;
    const snap = await getDoc(doc(db, "users", auth.currentUser.uid));
    if (!snap.exists()) return;
    const profile = snap.data();
    setUser((u) => ({
      ...u,
      displayName: profile.displayName || u.displayName,
      parentPinSet: Boolean(profile.parentPinHash),
      classroomIds: profile.classroomIds || [],
      orgId: profile.orgId || null,
      isSiteAdmin: Boolean(profile.isSiteAdmin),
    }));
  }

  // Only ever "active" when it's really the site admin's own doing - a
  // stale sessionStorage value from a different account can't leak
  // preview mode onto someone else.
  const isPreviewing = Boolean(user?.isSiteAdmin && previewRole);
  const effectiveRole = isPreviewing ? previewRole : user?.role;
  // Site-admin superpowers (see-any-school, bypass org checks) are
  // suspended while previewing, so the preview is an honest picture of
  // what that role actually sees - not "site admin with a different label".
  const effectiveIsSiteAdmin = user?.isSiteAdmin && !isPreviewing;

  const value = useMemo(
    () => ({
      user,
      loading,
      isFirebaseConfigured,
      login,
      signUp,
      logout,
      parentModeUnlocked,
      unlockParentMode,
      exitParentMode,
      setParentPin,
      verifyParentPin,
      refreshUserProfile,
      activeClassroomId,
      setActiveClassroomId,
      // Preview mode (site-admin only, client-side UI convenience)
      previewRole,
      isPreviewing,
      effectiveRole,
      effectiveIsSiteAdmin,
      startPreview,
      exitPreview,
      // Classroom/org management - thin wrappers around the Cloud
      // Functions that do the actual atomic, server-validated writes.
      createClassroom: createClassroomFn,
      regenerateClassCode: regenerateClassCodeFn,
      joinClassroomByCode: joinClassroomByCodeFn,
      createOrganization: createOrganizationFn,
      createOrgInviteCode: createOrgInviteCodeFn,
      redeemOrgInviteCode: redeemOrgInviteCodeFn,
      reviewJoinRequest: reviewJoinRequestFn,
    }),
    [
      user,
      loading,
      parentModeUnlocked,
      activeClassroomId,
      previewRole,
      isPreviewing,
      effectiveRole,
      effectiveIsSiteAdmin,
      startPreview,
      exitPreview,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
