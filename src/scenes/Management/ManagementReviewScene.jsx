import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { collection, doc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import { db, isFirebaseConfigured } from "../../firebase";
import "./Management.css";

export default function ManagementReviewScene() {
  const { user } = useAuth();
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const snap = await getDocs(
      query(collection(db, "organizations"), where("verificationStatus", "==", "pending"))
    );
    setPending(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  if (!user?.isSiteAdmin) return <Navigate to="/management" replace />;

  async function handleDecision(orgId, decision) {
    setActingId(orgId);
    setError("");
    try {
      await updateDoc(doc(db, "organizations", orgId), { verificationStatus: decision });
      setPending((prev) => prev.filter((o) => o.id !== orgId));
    } catch (err) {
      setError(err.message || "Couldn't update that application - try again.");
    } finally {
      setActingId(null);
    }
  }

  return (
    <div>
      <h1 className="mgmt-page-title">Pending Applications</h1>
      <p className="mgmt-page-sub">
        Schools waiting on manual review before they can invite teachers or
        see their rosters.
      </p>

      {error && <p className="school-dashboard-card__error">{error}</p>}

      <div className="mgmt-table-card">
        {loading ? (
          <p className="mgmt-table__empty">Loading…</p>
        ) : pending.length === 0 ? (
          <p className="mgmt-table__empty">No pending applications right now.</p>
        ) : (
          <table className="mgmt-table">
            <thead>
              <tr>
                <th>School</th>
                <th>Contact</th>
                <th>Website</th>
                <th>Address</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((org) => (
                <tr key={org.id}>
                  <td>{org.name}</td>
                  <td>
                    {org.contactName && <div>{org.contactName}</div>}
                    {org.contactEmail && <div>{org.contactEmail}</div>}
                    {org.contactPhone && <div>{org.contactPhone}</div>}
                  </td>
                  <td>{org.website || "—"}</td>
                  <td>{org.address || "—"}</td>
                  <td>
                    <div className="mgmt-review-actions">
                      <button
                        className="mgmt-review-actions__approve"
                        onClick={() => handleDecision(org.id, "verified")}
                        disabled={actingId === org.id}
                      >
                        {actingId === org.id ? "…" : "Approve"}
                      </button>
                      <button
                        className="mgmt-review-actions__reject"
                        onClick={() => handleDecision(org.id, "rejected")}
                        disabled={actingId === org.id}
                      >
                        Reject
                      </button>
                    </div>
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
