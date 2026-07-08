import { useOutletContext } from "react-router-dom";
import { useOrgRoster } from "../../hooks/useManagementData";
import "./Management.css";

export default function ManagementClassesScene() {
  const { orgId, orgName, isVerified } = useOutletContext();
  const { teachers, classrooms, students, loading } = useOrgRoster(isVerified ? orgId : null);

  function teacherNameFor(teacherId) {
    return teachers.find((t) => t.id === teacherId)?.displayName || "—";
  }

  function studentCountFor(classroomId) {
    return students.filter((s) => (s.classroomIds || []).includes(classroomId)).length;
  }

  if (!isVerified) {
    return (
      <div>
        <h1 className="mgmt-page-title">Classes</h1>
        <p className="mgmt-page-sub">Every class run by a teacher at {orgName}.</p>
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
      <h1 className="mgmt-page-title">Classes</h1>
      <p className="mgmt-page-sub">Every class run by a teacher at {orgName}.</p>

      <div className="mgmt-table-card">
        {loading ? (
          <p className="mgmt-table__empty">Loading…</p>
        ) : classrooms.length === 0 ? (
          <p className="mgmt-table__empty">No classes yet.</p>
        ) : (
          <table className="mgmt-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Teacher</th>
                <th>Students</th>
                <th>Class code</th>
              </tr>
            </thead>
            <tbody>
              {classrooms.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{teacherNameFor(c.teacherId)}</td>
                  <td>
                    <span className="mgmt-badge">{studentCountFor(c.id)}</span>
                  </td>
                  <td>{c.classCodeActive === false ? "inactive" : c.classCode}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
