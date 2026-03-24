
// Board layout that renders each issue column.
import React from "react";
import IssueColumn from "./IssueColumn";

export default function IssueBoard({ columns, issuesByColumn, usersById, onIssueOpen }) {
  return (
    <div className="container-fluid px-0">
      <div className="row g-3 mt-2">
        {columns.map((c) => (
          <div key={c.key} className="col-12 col-md-6 col-xl-3">
            <IssueColumn
              title={c.label}
              color={c.color}
              issues={issuesByColumn[c.key] || []}
              usersById={usersById}
              onIssueOpen={onIssueOpen}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
