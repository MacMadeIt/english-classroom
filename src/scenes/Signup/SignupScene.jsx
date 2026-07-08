import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./SignupScene.css";

const ROLES = [
  { value: "student", label: "Student" },
  { value: "teacher", label: "Teacher" },
  { value: "school_admin", label: "School" },
];

export default function SignupScene() {
  const { user, signUp, redeemOrgInviteCode, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState("student");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/classroom" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signUp({ email, password, displayName, role });

      if (role === "teacher" && schoolCode.trim()) {
        try {
          await redeemOrgInviteCode({ code: schoolCode.trim() });
        } catch {
          // Non-blocking - the account still exists, they can retry
          // linking a school later from My Classes.
        }
      }

      // Teachers/schools land somewhere they can immediately set up their
      // class/org; students go straight into the (still-placeholder)
      // classroom since joining a class is optional at signup.
      if (role === "teacher") navigate("/teacher/classes");
      else if (role === "school_admin") navigate("/school");
      else navigate("/classroom");
    } catch (err) {
      setError("Couldn't create that account - " + (err.message || "try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="signup-scene">
      <div className="signup-card">
        <h1 className="signup-card__title">Create an account</h1>

        {!isFirebaseConfigured && (
          <p className="signup-card__demo-note">
            Demo mode — Firebase isn't connected yet, so this just signs you
            in locally without saving anything.
          </p>
        )}

        <div className="signup-card__roles" role="tablist" aria-label="Account type">
          {ROLES.map((r) => (
            <button
              key={r.value}
              type="button"
              role="tab"
              aria-selected={role === r.value}
              className={`signup-card__role${role === r.value ? " signup-card__role--active" : ""}`}
              onClick={() => setRole(r.value)}
            >
              {r.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="signup-card__form">
          <label className="signup-field">
            <span>{role === "school_admin" ? "Your name" : "Name"}</span>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="name"
            />
          </label>
          <label className="signup-field">
            <span>Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label className="signup-field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>

          {role === "teacher" && (
            <>
              <label className="signup-field">
                <span>School code (optional)</span>
                <input
                  type="text"
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                  placeholder="From your school, if you have one"
                />
              </label>
              <p className="signup-card__hint">
                Free to sign up — you'll create your first class next. Have
                a code from your school? Enter it above to link up right
                away, or add it later from My Classes.
              </p>
            </>
          )}
          {role === "school_admin" && (
            <p className="signup-card__hint">
              You'll apply for a school account next. Applications go
              through a quick manual review before school-level features
              (inviting teachers, viewing rosters) unlock.
            </p>
          )}
          {role === "student" && (
            <p className="signup-card__hint">
              You can join a class with a code from your teacher right after
              signing up, or later from Settings.
            </p>
          )}

          {error && <p className="signup-card__error">{error}</p>}

          <button className="signup-card__submit tap-target" disabled={submitting}>
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="signup-card__login-link">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
