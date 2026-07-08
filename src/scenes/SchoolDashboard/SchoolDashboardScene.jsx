import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import { db, isFirebaseConfigured } from "../../firebase";
import "./SchoolDashboardScene.css";

export default function SchoolDashboardScene() {
  const { user, createOrganization, createOrgInviteCode, refreshUserProfile } = useAuth();
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const [inviteCode, setInviteCode] = useState("");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!isFirebaseConfigured || !user?.orgId) {
        setLoading(false);
        return;
      }
      const snap = await getDoc(doc(db, "organizations", user.orgId));
      if (!cancelled && snap.exists()) setOrg({ id: snap.id, ...snap.data() });
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user?.orgId]);

  async function handleCreateOrg(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError("");
    try {
      await createOrganization({ name, website, address, contactName, contactEmail, contactPhone });
      await refreshUserProfile();
    } catch (err) {
      setError(err.message || "Couldn't create your school profile - try again.");
    } finally {
      setCreating(false);
    }
  }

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

  const status = org?.verificationStatus || "pending";
  const isVerified = status === "verified";

  return (
    <div className="school-dashboard-scene">
      <div className="school-dashboard-card">
        <Link to="/settings" className="school-dashboard-card__back">
          ← Back to settings
        </Link>
        <h1>School Info</h1>

        {!isFirebaseConfigured && (
          <p className="school-dashboard-card__demo-note">
            Demo mode — Firebase isn't connected yet, so nothing here can
            actually be saved.
          </p>
        )}

        {loading ? (
          <p className="school-dashboard-card__empty">Loading…</p>
        ) : !user?.orgId ? (
          <form className="school-dashboard-card__form" onSubmit={handleCreateOrg}>
            <p className="school-dashboard-card__hint">
              Apply for a school account. We manually review applications -
              once approved, you'll be able to invite teachers and see your
              school's rosters in the Management portal.
            </p>
            <label>
              <span>School name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label>
              <span>Website</span>
              <input value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
            <label>
              <span>Address</span>
              <input value={address} onChange={(e) => setAddress(e.target.value)} />
            </label>
            <label>
              <span>Contact name</span>
              <input value={contactName} onChange={(e) => setContactName(e.target.value)} />
            </label>
            <label>
              <span>Contact email</span>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </label>
            <label>
              <span>Contact phone</span>
              <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            </label>
            {error && <p className="school-dashboard-card__error">{error}</p>}
            <button type="submit" disabled={creating || !name.trim()}>
              {creating ? "Submitting…" : "Submit application"}
            </button>
          </form>
        ) : (
          <>
            <div className="school-dashboard-card__status">
              <span>{org?.name || "Your school"}</span>
              <span className={`school-dashboard-card__badge school-dashboard-card__badge--${status}`}>
                {status}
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

            {status === "pending" && (
              <p className="school-dashboard-card__pending-note">
                Your application is under review. Once approved, you'll be
                able to invite teachers and see your school's rosters in the
                Management portal.
              </p>
            )}
            {status === "rejected" && (
              <p className="school-dashboard-card__rejected-note">
                Your application wasn't approved. Contact support if you
                think this is a mistake.
              </p>
            )}

            <section className="school-dashboard-card__section">
              <h2>Invite a teacher</h2>
              <p>
                Generate a code and share it with a teacher — they enter it
                from their own account settings to link up with your school.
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
          </>
        )}
      </div>
    </div>
  );
}
