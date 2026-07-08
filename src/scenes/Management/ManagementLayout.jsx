import { useEffect, useState } from "react";
import { NavLink, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useOrgList } from "../../hooks/useManagementData";
import "./Management.css";

export default function ManagementLayout() {
  const { user, effectiveRole, effectiveIsSiteAdmin, isPreviewing, exitPreview } = useAuth();
  const { orgs, loading: loadingOrgs } = useOrgList();
  const [selectedOrgId, setSelectedOrgId] = useState(null);

  const canAccess = effectiveRole === "school_admin" || effectiveIsSiteAdmin;

  // school_admin (real or previewed) is locked to their own school; a
  // true site admin can browse any school, defaulting to their own if
  // they have one.
  useEffect(() => {
    if (effectiveRole === "school_admin") {
      setSelectedOrgId(user?.orgId || null);
    } else if (effectiveIsSiteAdmin && !selectedOrgId && orgs.length) {
      setSelectedOrgId(user?.orgId && orgs.some((o) => o.id === user.orgId) ? user.orgId : orgs[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveRole, user?.orgId, effectiveIsSiteAdmin, orgs]);

  if (!canAccess) return <Navigate to="/classroom" replace />;

  const activeOrg = orgs.find((o) => o.id === selectedOrgId);
  const orgId = effectiveRole === "school_admin" && !effectiveIsSiteAdmin ? user?.orgId : selectedOrgId;
  const isVerified = activeOrg?.verificationStatus === "verified";

  if (effectiveRole === "school_admin" && !effectiveIsSiteAdmin && !user?.orgId) {
    return (
      <div className="mgmt-shell">
        <div className="mgmt-empty-state">
          <h1>Set up your school first</h1>
          <p>
            You need a school profile before the Management portal has
            anything to show.
          </p>
          <NavLink to="/school" className="mgmt-empty-state__link">
            Go set up your school →
          </NavLink>
        </div>
      </div>
    );
  }

  return (
    <div className="mgmt-shell">
      <aside className="mgmt-sidebar">
        <div className="mgmt-sidebar__brand">
          <span>Management</span>
          <NavLink to="/classroom" className="mgmt-sidebar__exit">
            ← Classroom view
          </NavLink>
        </div>

        {isPreviewing && (
          <div className="mgmt-sidebar__preview-banner">
            <span>Previewing as {effectiveRole}</span>
            <button onClick={exitPreview}>Exit preview</button>
          </div>
        )}

        {effectiveIsSiteAdmin && (
          <div className="mgmt-sidebar__org-picker">
            <label>
              <span>School</span>
              {loadingOrgs ? (
                <p className="mgmt-sidebar__org-loading">Loading…</p>
              ) : (
                <select
                  value={selectedOrgId || ""}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                >
                  {orgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              )}
            </label>
          </div>
        )}

        <nav className="mgmt-sidebar__nav">
          <NavLink to="/management" end>
            Overview
          </NavLink>
          <NavLink to="/management/teachers">Teachers</NavLink>
          <NavLink to="/management/classes">Classes</NavLink>
          <NavLink to="/management/students">Students</NavLink>
          <NavLink to="/management/school-info">School Info</NavLink>
          {effectiveIsSiteAdmin && (
            <NavLink to="/management/review" className="mgmt-sidebar__nav-review">
              Pending Applications
            </NavLink>
          )}
        </nav>
      </aside>

      <main className="mgmt-main">
        {orgId ? (
          <Outlet
            context={{
              orgId,
              orgName: activeOrg?.name || (effectiveRole === "school_admin" ? "Your school" : "This school"),
              isVerified,
              verificationStatus: activeOrg?.verificationStatus || "pending",
            }}
          />
        ) : (
          <p className="mgmt-empty-state__inline">No school selected.</p>
        )}
      </main>
    </div>
  );
}
