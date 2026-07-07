import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import { db, isFirebaseConfigured } from "../../firebase";
import "./TeacherClassesScene.css";

export default function TeacherClassesScene() {
  const {
    user,
    createClassroom,
    regenerateClassCode,
    redeemOrgInviteCode,
    refreshUserProfile,
    setActiveClassroomId,
  } = useAuth();
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newClassName, setNewClassName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [regeneratingId, setRegeneratingId] = useState(null);

  const [inviteCode, setInviteCode] = useState("");
  const [linking, setLinking] = useState(false);
  const [linkMessage, setLinkMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!isFirebaseConfigured || !user) {
        setLoading(false);
        return;
      }
      const q = query(collection(db, "classrooms"), where("teacherId", "==", user.uid));
      const snap = await getDocs(q);
      if (cancelled) return;
      setClasses(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleCreate(e) {
    e.preventDefault();
    const name = newClassName.trim();
    if (!name) return;
    setCreating(true);
    setError("");
    try {
      const { classroomId, classCode } = await createClassroom({ name });
      setClasses((prev) => [
        ...prev,
        { id: classroomId, name, classCode, classCodeActive: true },
      ]);
      setNewClassName("");
    } catch (err) {
      setError(err.message || "Couldn't create that class - try again.");
    } finally {
      setCreating(false);
    }
  }

  async function handleRegenerate(classroomId) {
    setRegeneratingId(classroomId);
    setError("");
    try {
      const { classCode } = await regenerateClassCode({ classroomId });
      setClasses((prev) =>
        prev.map((c) => (c.id === classroomId ? { ...c, classCode } : c))
      );
    } catch (err) {
      setError(err.message || "Couldn't regenerate that code - try again.");
    } finally {
      setRegeneratingId(null);
    }
  }

  async function handleLinkSchool(e) {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setLinking(true);
    setError("");
    setLinkMessage("");
    try {
      const { orgName } = await redeemOrgInviteCode({ code: inviteCode });
      await refreshUserProfile();
      setLinkMessage(`Linked to ${orgName}.`);
      setInviteCode("");
    } catch (err) {
      setError(err.message || "Couldn't find that invite code.");
    } finally {
      setLinking(false);
    }
  }

  function handleViewClassroom(classroomId) {
    setActiveClassroomId(classroomId);
    navigate("/classroom");
  }

  return (
    <div className="teacher-classes-scene">
      <div className="teacher-classes-card">
        <Link to="/settings" className="teacher-classes-card__back">
          ← Back to settings
        </Link>
        <h1>My Classes</h1>

        {!isFirebaseConfigured && (
          <p className="teacher-classes-card__demo-note">
            Demo mode — Firebase isn't connected yet, so classes can't
            actually be created or saved here.
          </p>
        )}

        <form className="teacher-classes-card__new" onSubmit={handleCreate}>
          <input
            type="text"
            placeholder="New class name (e.g. Period 3 English)"
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
          />
          <button type="submit" disabled={creating || !newClassName.trim()}>
            {creating ? "Creating…" : "Create class"}
          </button>
        </form>

        {error && <p className="teacher-classes-card__error">{error}</p>}

        {loading ? (
          <p className="teacher-classes-card__empty">Loading your classes…</p>
        ) : classes.length === 0 ? (
          <p className="teacher-classes-card__empty">
            No classes yet — create your first one above.
          </p>
        ) : (
          <ul className="teacher-classes-list">
            {classes.map((c) => (
              <li key={c.id} className="teacher-classes-list__item">
                <div>
                  <p className="teacher-classes-list__name">{c.name}</p>
                  <p className="teacher-classes-list__code">
                    Class code: <strong>{c.classCode}</strong>
                  </p>
                </div>
                <div className="teacher-classes-list__actions">
                  <button
                    className="teacher-classes-list__regenerate"
                    onClick={() => handleRegenerate(c.id)}
                    disabled={regeneratingId === c.id}
                  >
                    {regeneratingId === c.id ? "…" : "New code"}
                  </button>
                  <button
                    className="teacher-classes-list__view"
                    onClick={() => handleViewClassroom(c.id)}
                  >
                    View / edit →
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="teacher-classes-card__hint">
          Share a class's code with your students so they can join it. Get a
          new code any time (e.g. at the start of a new semester) — the old
          code stops working immediately.
        </p>

        {user?.orgId ? (
          <p className="teacher-classes-card__linked">Linked to your school ✓</p>
        ) : (
          <form className="teacher-classes-card__link-school" onSubmit={handleLinkSchool}>
            <h2>Have a school invite code?</h2>
            <div className="teacher-classes-card__new">
              <input
                type="text"
                placeholder="Invite code"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              />
              <button type="submit" disabled={linking || !inviteCode.trim()}>
                {linking ? "Linking…" : "Link school"}
              </button>
            </div>
            {linkMessage && <p className="teacher-classes-card__success">{linkMessage}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
