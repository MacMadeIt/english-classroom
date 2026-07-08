import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import { db, isFirebaseConfigured } from "../../firebase";
import { useOrgRoster } from "../../hooks/useManagementData";
import "./Management.css";

export default function ManagementTeachersScene() {
  const { orgId, orgName, isVerified } = useOutletContext();
  const { reviewJoinRequest } = useAuth();
  const { teachers, classrooms, loading } = useOrgRoster(isVerified ? orgId : null);

  const [pendingRequests, setPendingRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [error, setError] = useState("");

  async function loadRequests() {
    if (!isFirebaseConfigured || !isVerified || !orgId) {
      setLoadingRequests(false);
      return;
    }
    setLoadingRequests(true);
    const snap = await getDocs(
      query(
        collection(db, "orgJoinRequests"),
        where("orgId", "==", orgId),
        where("status", "==", "pending")
      )
    );
    setPendingRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoadingRequests(false);
  }

  useEffect(() => {
    loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, isVerified]);

  async function handleDecision(requestId, decision) {
    setActingId(requestId);
    setError("");
    try {
      await reviewJoinRequest({ requestId, decision });
      setPendingRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err) {
      setError(err.message || "Couldn't update that request - try again.");
    } finally {
      setActingId(null);
    }
  }

  function classCountFor(teacherId) {
    return classrooms.filter((c) => c.teacherId === teacherId).length;
  }

  if (!isVerified) {
    return (
      <div>
        <h1 className="mgmt-page-title">Teachers</h1>
        <p className="mgmt-page-sub">Every teacher linked to {orgName}.</p>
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
      <h1 className="mgmt-page-title">Teachers</h1>
      <p className="mgmt-page-sub">Every teacher linked to {orgName}.</p>

      {!loadingRequests && pendingRequests.length > 0 && (
        <div className="mgmt-table-card">
          <table className="mgmt-table">
            <thead>
              <tr>
                <th>Requesting to join</th>
                <th>Email</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingRequests.map((r) => (
                <tr key={r.id}>
                  <td>{r.teacherName || "—"}</td>
                  <td>{r.teacherEmail || "—"}</td>
                  <td>
                    <div className="mgmt-review-actions">
                      <button
                        className="mgmt-review-actions__approve"
                        onClick={() => handleDecision(r.id, "approved")}
                        disabled={actingId === r.id}
                      >
                        {actingId === r.id ? "…" : "Approve"}
                      </button>
                      <button
                        className="mgmt-review-actions__reject"
                        onClick={() => handleDecision(r.id, "rejected")}
                        disabled={actingId === r.id}
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {error && <p className="school-dashboard-card__error">{error}</p>}

      <div className="mgmt-table-card">
        {loading ? (
          <p className="mgmt-table__empty">Loading…</p>
        ) : teachers.length === 0 ? (
          <p className="mgmt-table__empty">
            No teachers yet — share your school's invite code (School Info) with a teacher to get started.
          </p>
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
              {teachers.map((t) => (
                <tr key={t.id}>
                  <td>{t.displayName || "—"}</td>
                  <td>{t.email || "—"}</td>
                  <td>
                    <span className="mgmt-badge">{classCountFor(t.id)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
