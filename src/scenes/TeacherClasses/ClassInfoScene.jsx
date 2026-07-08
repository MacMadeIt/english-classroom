import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../../firebase";
import "../ParentDashboard/ParentDashboardScene.css";

export default function ClassInfoScene() {
  const { classroomId } = useParams();
  const [classroom, setClassroom] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!isFirebaseConfigured || !classroomId) return;
      const snap = await getDoc(doc(db, "classrooms", classroomId));
      if (!cancelled && snap.exists()) setClassroom({ id: snap.id, ...snap.data() });
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [classroomId]);

  return (
    <div className="parent-dashboard">
      <div className="parent-dashboard__card">
        <Link to="/teacher/classes" className="parent-dashboard__back">
          ← Back to my classes
        </Link>
        <h1>{classroom?.name || "Class"} info</h1>
        <p className="parent-dashboard__note">
          This is a placeholder — real class performance data (scores,
          completion, engagement) will show here once that system is built.
          For now, this reserves the spot in the UI.
        </p>

        <div className="parent-dashboard__stats">
          <div className="stat-card">
            <span className="stat-card__value">—</span>
            <span className="stat-card__label">Students</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__value">—</span>
            <span className="stat-card__label">Avg. score</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__value">—</span>
            <span className="stat-card__label">Games played</span>
          </div>
        </div>
      </div>
    </div>
  );
}
