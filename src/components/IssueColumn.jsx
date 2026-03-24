
// Single board column with header count and issue cards.
import React from "react";
import IssueCard from "./IssueCard";

export default function IssueColumn({
  title,
  color = "#86BC25",
  issues = [],
  usersById,
  onIssueOpen,
}) {
  return (
    <section
      className="card shadow-sm h-100"
      style={{ borderRadius: 12, borderTop: `5px solid ${color}` }}
    >
      <div className="card-header bg-white" style={{ borderTopLeftRadius: 12, borderTopRightRadius: 12 }}>
        <div className="d-flex align-items-center justify-content-between">
          <div className="fw-bold">{title}</div>
          <span
            className="badge rounded-pill text-white"
            style={{ backgroundColor: color }}
          >
            {issues.length}
          </span>
        </div>
      </div>

      <div className="card-body">
        <div className="d-grid gap-2">
          {issues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              assigneeUser={usersById?.[issue.assignee]}
              onOpen={onIssueOpen}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
