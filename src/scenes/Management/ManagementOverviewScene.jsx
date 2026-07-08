import { useOutletContext } from "react-router-dom";
import { useOrgRoster } from "../../hooks/useManagementData";
import "./Management.css";

export default function ManagementOverviewScene() {
  const { orgId, orgName } = useOutletContext();
  const { teachers, classrooms, students, loading } = useOrgRoster(orgId);

  return (
    <div>
      <h1 className="mgmt-page-title">{orgName}</h1>
      <p className="mgmt-page-sub">Overview of your school on English Classroom.</p>

      {loading ? (
        <p className="mgmt-empty-state__inline">Loading…</p>
      ) : (
        <div className="mgmt-stats">
          <div className="mgmt-stat-card">
            <div className="mgmt-stat-card__value">{teachers.length}</div>
            <div className="mgmt-stat-card__label">Teachers</div>
          </div>
          <div className="mgmt-stat-card">
            <div className="mgmt-stat-card__value">{classrooms.length}</div>
            <div className="mgmt-stat-card__label">Classes</div>
          </div>
          <div className="mgmt-stat-card">
            <div className="mgmt-stat-card__value">{students.length}</div>
            <div className="mgmt-stat-card__label">Students</div>
          </div>
        </div>
      )}
    </div>
  );
}
