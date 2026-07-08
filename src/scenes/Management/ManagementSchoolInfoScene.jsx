import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import { db, isFirebaseConfigured } from "../../firebase";
import "../SchoolDashboard/SchoolDashboardScene.css";
import "./Management.css";

export default function ManagementSchoolInfoScene() {
  const { orgId, orgName, isVerified, verificationStatus } = useOutletContext();
  const { user, createOrgInviteCode } = useAuth();
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const isOwnSchool = orgId === user?.orgId;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!isFirebaseConfigured || !orgId) {
        setLoading(false);
        return;
      }
      const snap = await getDoc(doc(db, "organizations", orgId));
      if (!cancelled && snap.exists()) setOrg({ id: snap.id, ...snap.data() });
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [orgId]);

  async function handleGenerateInvite() {
    setGenerating(true);
    setError("");
    try {
      const { code } = await createOrgInviteCode();
      setInviteCode(code);
    } catch (err) {
      setError(err.message || "Couldn't generate an invite code - try again.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div>
      <h1 className="mgmt-page-title">School Info</h1>
      <p className="mgmt-page-sub">{orgName}</p>

      <div className="mgmt-table-card" style={{ padding: "var(--space-4)" }}>
        {loading ? (
          <p className="mgmt-table__empty">Loading…</p>
        ) : (
          <>
            <div className="school-dashboard-card__status">
              <span>{org?.name || orgName}</span>
              <span
                className={`school-dashboard-card__badge school-dashboard-card__badge--${verificationStatus}`}
              >
                {verificationStatus}
              </span>
            </div>

            <dl className="school-dashboard-card__details">
              {org?.website && (
                <>
                  <dt>Website</dt>
                  <dd>{org.website}</dd>
                </>
              )}
              {org?.address && (
                <>
                  <dt>Address</dt>
                  <dd>{org.address}</dd>
                </>
              )}
              {org?.contactName && (
                <>
                  <dt>Contact</dt>
                  <dd>{org.contactName}</dd>
                </>
              )}
              {org?.contactEmail && (
                <>
                  <dt>Contact email</dt>
                  <dd>{org.contactEmail}</dd>
                </>
              )}
              {org?.contactPhone && (
                <>
                  <dt>Contact phone</dt>
                  <dd>{org.contactPhone}</dd>
                </>
              )}
            </dl>

            {verificationStatus === "pending" && (
              <p className="school-dashboard-card__pending-note">
                This application is under review.
              </p>
            )}
            {verificationStatus === "rejected" && (
              <p className="school-dashboard-card__rejected-note">
                This application wasn't approved.
              </p>
            )}

            {isOwnSchool && (
              <section className="school-dashboard-card__section">
                <h2>Invite a teacher</h2>
                <p>
                  Generate a code and share it with a teacher — they enter it
                  from their own account settings to request joining your
                  school.
                </p>
                {isVerified ? (
                  <>
                    <button onClick={handleGenerateInvite} disabled={generating}>
                      {generating ? "Generating…" : "Generate invite code"}
                    </button>
                    {inviteCode && (
                      <p className="school-dashboard-card__code">
                        Invite code: <strong>{inviteCode}</strong>
                      </p>
                    )}
                  </>
                ) : (
                  <p className="school-dashboard-card__locked-note">
                    Available once your school is verified.
                  </p>
                )}
                {error && <p className="school-dashboard-card__error">{error}</p>}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
