import { useOutletContext } from "react-router-dom";
import { useOrgRoster } from "../../hooks/useManagementData";
import "./Management.css";

export default function ManagementStudentsScene() {
  const { orgId, orgName, isVerified } = useOutletContext();
  const { classrooms, students, loading } = useOrgRoster(isVerified ? orgId : null);

  function classNamesFor(student) {
    const ids = student.classroomIds || [];
    const names = classrooms.filter((c) => ids.includes(c.id)).map((c) => c.name);
    return names.length ? names.join(", ") : "—";
  }

  if (!isVerified) {
    return (
      <div>
        <h1 className="mgmt-page-title">Students</h1>
        <p className="mgmt-page-sub">Every student enrolled in one of {orgName}'s classes.</p>
        <div className="mgmt-table-card">
          <p className="mgmt-table__empty">
            Available once your school is verified — see School Info for status.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mgmt-page-title">Students</h1>
      <p className="mgmt-page-sub">
        Every student enrolled in one of {orgName}'s classes.
      </p>

      <div className="mgmt-table-card">
        {loading ? (
          <p className="mgmt-table__empty">Loading…</p>
        ) : students.length === 0 ? (
          <p className="mgmt-table__empty">No students yet.</p>
        ) : (
          <table className="mgmt-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Classes</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>{s.displayName || "—"}</td>
                  <td>{s.email || "—"}</td>
                  <td>{classNamesFor(s)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
