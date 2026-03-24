
// Read-only issue details page for project owners.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getIssueById } from "../../api/itsApi";

import DashboardHeader from "../../components/DashboardHeader";
import DashboardSidebar from "../../components/DashboardSidebar";

import {
  fetchIssuesCreatedByUserId,
  fetchProjectsByOwnerId,
} from "../../Services/projectService";
import { fetchUserDetailsById } from "../../Services/userService";

function getStoredUser() {
  try {
    const raw = localStorage.getItem("its_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function normalizeRole(role) {
  return String(role || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
}

function extractErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

function formatDate(dateLike) {
  if (!dateLike) return "-";
  const value = new Date(dateLike);
  if (Number.isNaN(value.getTime())) return String(dateLike);
  return value.toLocaleString();
}

function parseTags(tags) {
  if (!tags) return [];
  if (Array.isArray(tags)) {
    return tags.map(String).map((t) => t.trim()).filter(Boolean);
  }
  return String(tags)
    .split(/[, ]+/g)
    .map((t) => t.trim())
    .filter(Boolean);
}

export default function IssueDetailsPage() {
  const navigate = useNavigate();
  const { issueId } = useParams();
  const user = useMemo(() => getStoredUser(), []);

  const [issue, setIssue] = useState(null);
  const [assigneeName, setAssigneeName] = useState("");
  const [projectsCreatedCount, setProjectsCreatedCount] = useState(0);
  const [issuesCreatedCount, setIssuesCreatedCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }

    if (normalizeRole(user.role) !== "PROJECT_OWNER") {
      navigate("/assignee", { replace: true });
    }
  }, [navigate, user]);

  useEffect(() => {
    if (!user?.userId || !issueId) return;

    const ac = new AbortController();

    (async () => {
      setError("");
      setLoading(true);

      try {
        const [fetchedIssue, projects, createdIssues] = await Promise.all([
          getIssueById(issueId, { signal: ac.signal }),
          fetchProjectsByOwnerId(user.userId, { signal: ac.signal }),
          fetchIssuesCreatedByUserId(user.userId, { signal: ac.signal }),
        ]);

        setIssue(fetchedIssue || null);
        setProjectsCreatedCount(Array.isArray(projects) ? projects.length : 0);
        setIssuesCreatedCount(Array.isArray(createdIssues) ? createdIssues.length : 0);

        if (fetchedIssue?.assignee) {
          try {
            const assignee = await fetchUserDetailsById(fetchedIssue.assignee, {
              signal: ac.signal,
            });
            setAssigneeName(assignee?.name || "");
          } catch {
            setAssigneeName("");
          }
        } else {
          setAssigneeName("");
        }
      } catch (fetchError) {
        if (fetchError?.name === "CanceledError") return;
        setError(extractErrorMessage(fetchError, "Failed to load issue details"));
      } finally {
        setLoading(false);
      }
    })();

    return () => ac.abort();
  }, [issueId, user?.userId]);

  const sidebarUser = {
    name: user?.name || "Project Owner",
    email: user?.email || "",
    profile: user?.profile || "",
    projectsCreatedCount,
    issuesCreatedCount,
  };

  const tagItems = parseTags(issue?.tags);

  return (
    <div className="d-flex min-vh-100 bg-light">
      <DashboardSidebar
        user={sidebarUser}
        activeNav="DASHBOARD"
        onNav={(key) => {
          if (key === "CREATE_PROJECT") navigate("/create-project");
          if (key === "CREATE_ISSUE") navigate("/create-issue");
          if (key === "DASHBOARD") navigate("/owner");
        }}
        onLogout={() => {
          localStorage.removeItem("its_user");
          navigate("/login", { replace: true });
        }}
      />

      <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
        <div className="bg-white border-bottom">
          <DashboardHeader title="Issue Tracking System" showSearch={false} />
        </div>

        <div className="container-fluid py-3 flex-grow-1" style={{ minWidth: 0 }}>
          <nav aria-label="breadcrumb" className="mb-3">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item">
                <Link to="/owner" className="text-decoration-none text-warning">
                  Project Board
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                Issue Details
              </li>
            </ol>
          </nav>

          {error ? (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          ) : null}

          {loading ? (
            <div className="d-flex align-items-center gap-2 text-secondary">
              <div className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              <div>Loading issue details...</div>
            </div>
          ) : issue ? (
            <>
              <div className="d-flex flex-column flex-lg-row align-items-start align-items-lg-center justify-content-between gap-2 mb-3">
                <div style={{ minWidth: 0 }}>
                  <h3 className="mb-1 text-truncate">{issue.summary || "Issue"}</h3>
                  <div className="text-body-secondary small">
                    Issue ID: {issue.id ?? "-"}
                  </div>
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-warning fw-semibold"
                    onClick={() => navigate(`/issues/${issue.id}/edit`)}
                  >
                    Edit Issue
                  </button>
                  <Link to="/owner" className="btn btn-outline-secondary">
                    Back
                  </Link>
                </div>
              </div>

              <div className="row g-3">
                {/* Left: description + details */}
                <div className="col-12 col-lg-8">
                  <div className="card shadow-sm">
                    <div className="card-body">
                      <div className="mb-3">
                        <div className="fw-semibold mb-1">Description</div>
                        <div className="text-body-secondary">
                          {issue.description || "-"}
                        </div>
                      </div>

                      <hr />

                      <div className="fw-semibold mb-2">Details</div>

                      <div className="row g-2 small">
                        <div className="col-12 col-md-6">
                          <div>
                            <strong>Type:</strong> {issue.type || "-"}
                          </div>
                          <div className="mt-2">
                            <strong>Sprint:</strong> {issue.sprint || "-"}
                          </div>
                          <div className="mt-2">
                            <strong>Priority:</strong> {issue.priority || "-"}
                          </div>
                          <div className="mt-2">
                            <strong>Story Points:</strong> {issue.storyPoint ?? "-"}
                          </div>
                        </div>

                        <div className="col-12 col-md-6">
                          <div>
                            <strong>Status:</strong> {issue.status || "-"}
                          </div>
                          <div className="mt-2">
                            <strong>Project:</strong> {issue.project ?? "-"}
                          </div>
                          <div className="mt-2">
                            <strong>Assignee:</strong> {assigneeName || issue.assignee || "-"}
                          </div>
                          <div className="mt-2">
                            <strong>Tags:</strong>{" "}
                            {tagItems.length ? (
                              <span className="ms-1 d-inline-flex flex-wrap gap-1">
                                {tagItems.map((t, idx) => {
                                  const text = t.startsWith("#") ? t : `#${t}`;
                                  return (
                                    <span
                                      key={`${text}-${idx}`}
                                      className="badge text-bg-success"
                                    >
                                      {text}
                                    </span>
                                  );
                                })}
                              </span>
                            ) : (
                              "-"
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: meta card */}
                <div className="col-12 col-lg-4">
                  <div className="card shadow-sm">
                    <div className="card-body">
                      <div className="fw-semibold mb-2">Timeline</div>

                      <div className="small">
                        <div className="d-flex justify-content-between gap-3 py-1 border-bottom">
                          <span className="text-body-secondary">Created On</span>
                          <span className="text-end">{formatDate(issue.createdOn)}</span>
                        </div>
                        <div className="d-flex justify-content-between gap-3 py-1">
                          <span className="text-body-secondary">Last Updated</span>
                          <span className="text-end">{formatDate(issue.lastUpdated)}</span>
                        </div>
                      </div>

                      <hr />

                      <div className="fw-semibold mb-2">Quick View</div>
                      <div className="small">
                        <div className="d-flex justify-content-between gap-3 py-1 border-bottom">
                          <span className="text-body-secondary">Status</span>
                          <span className="text-end">{issue.status || "-"}</span>
                        </div>
                        <div className="d-flex justify-content-between gap-3 py-1">
                          <span className="text-body-secondary">Priority</span>
                          <span className="text-end">{issue.priority || "-"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="alert alert-warning" role="alert">
              Issue not found
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
