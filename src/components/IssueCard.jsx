
// Issue preview card used inside board columns.
import React from "react";
import { resolveAssetUrl } from "../Utilities/sessionUtils";

// Formats YYYY-MM-DD into DD-MM-YYYY for compact card display.
function formatDateAsDDMMYYYY(isoDate) {
  if (!isoDate) return "";
  const rawDate = String(isoDate);
  const [year, month, day] = rawDate.split("-");
  if (!year || !month || !day) return rawDate;
  return `${day}-${month}-${year}`;
}

// Creates initials fallback when assignee image is unavailable.
function getInitials(nameOrEmail) {
  const normalizedValue = (nameOrEmail || "").trim();
  if (!normalizedValue) return "?";
  const nameParts = normalizedValue.split(/\s+/).slice(0, 2);
  return nameParts.map((part) => part[0]?.toUpperCase()).join("");
}

// Truncates long text so the card stays compact.
function truncateText(value, maxLength = 120) {
  const normalizedValue = value || "";
  return normalizedValue.length > maxLength
    ? normalizedValue.slice(0, maxLength - 1) + "…"
    : normalizedValue;
}

// Maps priority values to bootstrap badge color classes.
function getPriorityBadgeClass(priority) {
  const normalizedPriority = String(priority || "").toUpperCase();
  if (normalizedPriority === "CRITICAL") return "text-bg-danger";
  if (normalizedPriority === "HIGH") return "text-bg-warning";
  if (normalizedPriority === "MEDIUM") return "text-bg-primary";
  if (normalizedPriority === "LOW") return "text-bg-success";
  return "text-bg-secondary";
}

export default function IssueCard({ issue, assigneeUser, onOpen }) {
  const createdDate = formatDateAsDDMMYYYY(issue?.createdOn);

  const assigneeDisplayName =
    assigneeUser?.name ||
    (issue?.assignee !== null && issue?.assignee !== undefined
      ? `User #${issue.assignee}`
      : "Unassigned");

  const assigneeProfileUrl = resolveAssetUrl(assigneeUser?.profile);

  const isClickable = Boolean(onOpen);
  const handleOpen = () => onOpen?.(issue);

  return (
    <article
      className={`card shadow-sm ${isClickable ? "" : ""}`}
      style={{
        cursor: isClickable ? "pointer" : "default",
        borderRadius: 12,
      }}
      onClick={isClickable ? handleOpen : undefined}
      onKeyDown={
        isClickable
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleOpen();
              }
            }
          : undefined
      }
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
    >
      <div className="card-body">
        <div className="d-flex justify-content-between text-muted small mb-2">
          <div>Id: {issue?.id}</div>
          <div>{createdDate}</div>
        </div>

        <div className="fw-bold mb-1">{issue?.summary || "(No summary)"}</div>
        <div className="text-body-secondary small">
          {truncateText(issue?.description)}
        </div>

        <div className="d-flex justify-content-between align-items-center mt-3">
          <div className="d-flex align-items-center gap-2">
            {assigneeProfileUrl ? (
              <img
                src={assigneeProfileUrl}
                alt={assigneeDisplayName}
                className="rounded-circle flex-shrink-0"
                style={{ width: 32, height: 32, objectFit: "cover" }}
                onError={(event) => (event.currentTarget.style.display = "none")}
              />
            ) : (
              <div
                className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 bg-secondary text-white"
                style={{ width: 32, height: 32, fontSize: 12, fontWeight: 700 }}
                aria-hidden="true"
              >
                {getInitials(assigneeDisplayName)}
              </div>
            )}

            <div className="small fw-semibold">{assigneeDisplayName}</div>
          </div>

          <span
            className={`badge rounded-pill ${getPriorityBadgeClass(
              issue?.priority
            )}`}
          >
            {String(issue?.priority || "N/A").toUpperCase()}
          </span>
        </div>
      </div>
    </article>
  );
}
