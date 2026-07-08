import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./LoginScene.css";

export default function LoginScene() {
  const { user, login, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={user.role === "site_admin" ? "/settings" : "/classroom"} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/classroom");
    } catch {
      setError("That email or password didn't work. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-scene">
      <div className="login-card">
        <h1 className="login-card__title">English Classroom</h1>
        <p className="login-card__sub">Sign in to walk into class</p>

        {!isFirebaseConfigured && (
          <p className="login-card__demo-note">
            Demo mode — Firebase isn't connected yet, so any email/password
            works. Include "teacher" or "school" in the email to sign in as
            that role, or "siteadmin" to also get site-admin access.
          </p>
        )}

        <form onSubmit={handleSubmit} className="login-card__form">
          <label className="login-field">
            <span>Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label className="login-field">
            <span>Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>

          {error && <p className="login-card__error">{error}</p>}

          <button className="login-card__submit tap-target" disabled={submitting}>
            {submitting ? "Signing in…" : "Enter the classroom"}
          </button>
        </form>

        <p className="login-card__signup-link">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
