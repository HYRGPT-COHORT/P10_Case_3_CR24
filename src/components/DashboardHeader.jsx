
// Dashboard header with title and optional search input.
import React from "react";

export default function DashboardHeader({
  title,
  searchValue = "",
  onSearchChange = () => {},
  showSearch = true,
}) {
  return (
    <header className="bg-warning border-bottom">
      <div className="d-flex align-items-center justify-content-between gap-3 px-3 py-2">
        {showSearch ? (
          <div className="input-group" style={{ maxWidth: 640 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search issue by summary or description"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            <span className="input-group-text bg-white" aria-hidden="true">
              <i className="bi bi-search" />
            </span>
          </div>
        ) : (
          <div />
        )}

        <div className="fw-bold text-dark" style={{ whiteSpace: "nowrap" }}>
          {title}
        </div>
      </div>
    </header>
  );
}
