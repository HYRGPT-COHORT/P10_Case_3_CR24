
// Left sidebar with profile summary, navigation, and logout action.
import React, { useMemo, useState } from "react";
import { resolveUserProfileUrl } from "../Utilities/sessionUtils";

// Builds initials fallback text when no image can be shown.
function initials(nameOrEmail) {
  const s = (nameOrEmail || "").trim();
  if (!s) return "?";
  const parts = s.split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("");
}

// Default owner navigation used when page does not provide custom nav items.
const DEFAULT_NAV_ITEMS = [
  { key: "DASHBOARD", label: "Project Dashboard", icon: "bi-speedometer2" },
  { key: "CREATE_PROJECT", label: "Create Project", icon: "bi-plus-square" },
  { key: "CREATE_ISSUE", label: "Create Issue", icon: "bi-bug" },
];

export default function DashboardSidebar({
  user,
  stats,
  activeNav,
  onNav,
  onLogout,
  navItems = DEFAULT_NAV_ITEMS,
}) {
  // Uses provided stats if available; otherwise derives owner stats from user payload.
  const resolvedStats = stats || [
    { num: user?.projectsCreatedCount ?? 0, label: "Projects\nCreated" },
    { num: user?.issuesCreatedCount ?? 0, label: "Issues\nCreated" },
  ];

  // Enables single-stat and two-stat layouts.
  const isSingle = resolvedStats.length === 1;

  const [imageFailed, setImageFailed] = useState(false);

  // Resolves profile image URL and forces generated fallback if the original URL fails.
  const profileImageUrl = useMemo(() => {
    if (imageFailed) return resolveUserProfileUrl({ ...(user || {}), profile: "" });
    return resolveUserProfileUrl(user);
  }, [imageFailed, user]);

  return (
    <aside
      className="d-flex flex-column text-light"
      style={{
        width: 230,
        minWidth: 230,
        maxWidth: 230,
        flexShrink: 0,
        background: "#1f242a",
        minHeight: "100vh",
        padding: "14px 12px",
        borderRight: "1px solid rgba(0, 224, 255, 0.65)",
      }}
    >
      {/* Profile */}
      <div className="text-center pb-3 mb-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        {/* Centered avatar */}
        <div className="d-flex justify-content-center mb-2">
          {profileImageUrl ? (
            <img
              src={profileImageUrl}
              alt="Profile"
              onError={() => setImageFailed(true)}
              className="d-block mx-auto"
              style={{
                width: 92,
                height: 92,
                borderRadius: "50%",
                objectFit: "cover",
                border: "3px solid #00a9e0",
              }}
            />
          ) : (
            <div
              className="d-grid mx-auto"
              style={{
                width: 92,
                height: 92,
                borderRadius: "50%",
                background: "#2b3340",
                placeItems: "center",
                fontWeight: 800,
                border: "3px solid #00a9e0",
              }}
            >
              {initials(user?.name || user?.email)}
            </div>
          )}
        </div>

        <div className="fw-bold mt-1" style={{ fontSize: 32, lineHeight: 1 }}>
          {user?.name || "—"}
        </div>
        <div className="small fw-semibold" style={{ color: "#f2b705" }}>
          {user?.email || "—"}
        </div>

        {/* Stats */}
        {isSingle ? (
          <div className="mt-3 d-flex justify-content-center">
            <div className="text-center">
              <div className="fs-4 fw-bold">{resolvedStats[0]?.num ?? 0}</div>
              <div className="small" style={{ opacity: 0.75, whiteSpace: "pre-line" }}>
                {resolvedStats[0]?.label || ""}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 d-flex justify-content-center align-items-stretch gap-2">
            {resolvedStats.slice(0, 2).map((s, i) => (
              <React.Fragment key={i}>
                {i > 0 && <div style={{ width: 1, background: "rgba(255,255,255,0.2)", margin: "0 6px" }} />}
                <div className="text-center px-1" style={{ minWidth: 72 }}>
                  <div className="fs-2 fw-bold">{s?.num ?? 0}</div>
                  <div className="small" style={{ opacity: 0.9, whiteSpace: "pre-line" }}>
                    {s?.label || ""}
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Nav */}
      {navItems.length > 0 && (
        <nav className="d-grid gap-2">
          {/* Highlights the active destination and emits nav key on click. */}
          {navItems.map(({ key, label, icon }) => {
            const isActive = activeNav === key;

            return (
              <button
                key={key}
                type="button"
                onClick={() => onNav?.(key)}
                className="btn text-start fw-semibold"
                style={{
                  borderRadius: 8,
                  border: "none",
                  color: "#f2b705",
                  background: isActive ? "rgba(242,183,5,0.12)" : "transparent",
                  boxShadow: "none",
                  padding: "8px 8px",
                }}
              >
                <span className="d-inline-flex align-items-center gap-2">
                  {icon ? <i className={`bi ${icon}`} aria-hidden="true" /> : null}
                  <span>{label}</span>
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Logout */}
      <div className="mt-auto pt-3">
        {/* Pinned at bottom so sign-out is always accessible. */}
        <button
          type="button"
          className="btn btn-outline-warning w-100 fw-bold text-start"
          onClick={onLogout}
          style={{
            borderRadius: 8,
            borderColor: "#f2b705",
            color: "#f2b705",
            background: "transparent",
            padding: "8px 10px",
          }}
        >
          <span className="d-inline-flex align-items-center gap-2">
            <i className="bi bi-box-arrow-right" aria-hidden="true" />
            <span>Logout</span>
          </span>
        </button>
      </div>
    </aside>
  );
}
