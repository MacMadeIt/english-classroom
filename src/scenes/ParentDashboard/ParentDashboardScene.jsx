import { Navigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./ParentDashboardScene.css";

export default function ParentDashboardScene() {
  const { parentModeUnlocked, user, exitParentMode } = useAuth();

  if (!parentModeUnlocked) return <Navigate to="/settings" replace />;

  return (
    <div className="parent-dashboard">
      <div className="parent-dashboard__card">
        <Link to="/settings" className="parent-dashboard__back">
          ← Back to settings
        </Link>
        <h1>{user?.displayName}'s progress</h1>
        <p className="parent-dashboard__note">
          This is a placeholder — the real dashboard will pull activity
          history and scores from Firestore once teachers start assigning
          games.
        </p>

        <div className="parent-dashboard__stats">
          <div className="stat-card">
            <span className="stat-card__value">12</span>
            <span className="stat-card__label">Activities done</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__value">86%</span>
            <span className="stat-card__label">Average score</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__value">4</span>
            <span className="stat-card__label">Day streak</span>
          </div>
        </div>

        <button className="parent-dashboard__exit" onClick={exitParentMode}>
          Exit Parent View
        </button>
      </div>
    </div>
  );
}
