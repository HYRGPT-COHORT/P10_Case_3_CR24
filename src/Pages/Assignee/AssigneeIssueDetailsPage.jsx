
// Assignee issue details page with status update workflow.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import DashboardHeader from "../../components/DashboardHeader";
import DashboardSidebar from "../../components/DashboardSidebar";

import {
  fetchIssueDetailsById,
  fetchIssuesAssignedToUser,
  fetchUserDetailsById,
  saveIssueUpdates,
} from "../../Services/issueService";

import { ASSIGNEE_STATUS_OPTIONS } from "../../Utilities/issueBoardUtils";

import {
  clearCurrentUserFromStorage,
  getApiErrorMessage,
  getCurrentUserFromStorage,
} from "../../Utilities/sessionUtils";

export default function AssigneeIssueDetailsPage() {
  const navigate = useNavigate();
  const { issueId } = useParams();
  const currentUser = useMemo(() => getCurrentUserFromStorage(), []);

  const [issueDetails, setIssueDetails] = useState(null);
  const [assigneeDisplayName, setAssigneeDisplayName] = useState("");
  const [assignedIssuesCount, setAssignedIssuesCount] = useState(0);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [savedStatus, setSavedStatus] = useState("");
  const [isLoadingPage, setIsLoadingPage] = useState(true);
  const [isSavingStatus, setIsSavingStatus] = useState(false);
  const [pageErrorMessage, setPageErrorMessage] = useState("");
  const [saveErrorMessage, setSaveErrorMessage] = useState("");

  // Guards page access by requiring an authenticated user.
  useEffect(() => {
    if (!currentUser) {
      navigate("/login", { replace: true });
    }
  }, [currentUser, navigate]);

  // Loads issue details, assignee name, and assigned issue count for sidebar stats.
  useEffect(() => {
    if (!issueId) return;

    const abortController = new AbortController();

    (async () => {
      setIsLoadingPage(true);
      setPageErrorMessage("");

      try {
        const fetchedIssueDetails = await fetchIssueDetailsById(issueId, {
          signal: abortController.signal,
        });

        setIssueDetails(fetchedIssueDetails || null);

        const currentIssueStatus = String(fetchedIssueDetails?.status || "");
        setSelectedStatus(currentIssueStatus);
        setSavedStatus(currentIssueStatus);

        if (fetchedIssueDetails?.assignee) {
          try {
            const [assigneeDetails, assigneeIssues] = await Promise.all([
              fetchUserDetailsById(fetchedIssueDetails.assignee, {
                signal: abortController.signal,
              }),
              fetchIssuesAssignedToUser(fetchedIssueDetails.assignee, {
                signal: abortController.signal,
              }),
            ]);

            setAssigneeDisplayName(assigneeDetails?.name || "");
            setAssignedIssuesCount(Array.isArray(assigneeIssues) ? assigneeIssues.length : 0);
          } catch {
            setAssigneeDisplayName("");
            setAssignedIssuesCount(0);
          }
        }
      } catch (error) {
        if (error?.name === "CanceledError") return;
        setPageErrorMessage(getApiErrorMessage(error, "Failed to load issue details"));
      } finally {
        setIsLoadingPage(false);
      }
    })();

    return () => abortController.abort();
  }, [issueId]);

  // Tracks whether status has changed to enable/disable save action.
  const hasStatusChanged = selectedStatus !== savedStatus;

  // Persists status update and returns to assignee dashboard on success.
  async function handleStatusSave() {
    if (!hasStatusChanged) return;

    try {
      setIsSavingStatus(true);
      setSaveErrorMessage("");
      await saveIssueUpdates(issueId, { status: selectedStatus });
      setSavedStatus(selectedStatus);
      navigate("/assignee");
    } catch (error) {
      setSaveErrorMessage(getApiErrorMessage(error, "Failed to update status"));
    } finally {
      setIsSavingStatus(false);
    }
  }

  // Clears user session and redirects to login.
  function handleLogout() {
    clearCurrentUserFromStorage();
    navigate("/login", { replace: true });
  }

  const sidebarUser = {
    name: currentUser?.name || "Assignee",
    email: currentUser?.email || "",
    profile: currentUser?.profile || "",
  };

  const sidebarStats = [{ num: assignedIssuesCount, label: "Issues\nAssigned" }];

  return (
    <div className="d-flex min-vh-100 bg-light">
      <DashboardSidebar
        user={sidebarUser}
        stats={sidebarStats}
        navItems={[]}
        activeNav=""
        onNav={() => {}}
        onLogout={handleLogout}
      />

      <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
        <div className="bg-white border-bottom">
          <DashboardHeader title="Issue Tracking System" showSearch={false} />
        </div>

        <div className="container-fluid py-3 flex-grow-1" style={{ minWidth: 0 }}>
          <nav aria-label="breadcrumb" className="mb-3">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item">
                <Link to="/assignee" className="text-decoration-none text-warning">
                  Issue Dashboard
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                Issue Details
              </li>
            </ol>
          </nav>

          {pageErrorMessage ? (
            <div className="alert alert-danger" role="alert">
              {pageErrorMessage}
            </div>
          ) : null}

          {isLoadingPage ? (
            <div className="d-flex align-items-center gap-2 text-secondary">
              <div className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              <div>Loading issue details...</div>
            </div>
          ) : issueDetails ? (
            <div className="row g-3">
              <div className="col-12">
                <div className="card shadow-sm">
                  <div className="card-body">
                    <div className="d-flex flex-column flex-lg-row gap-3 justify-content-between align-items-start">
                      <div style={{ minWidth: 0 }}>
                        <h4 className="mb-1 text-truncate">
                          {issueDetails.summary || "Issue"}
                        </h4>
                        <div className="text-body-secondary small">
                          Id: {issueDetails.id ?? "-"}
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-2">
                        <label className="form-label mb-0 small text-body-secondary">
                          Status
                        </label>
                        <select
                          className="form-select form-select-sm"
                          value={selectedStatus}
                          onChange={(event) => setSelectedStatus(event.target.value)}
                          style={{ minWidth: 180 }}
                        >
                          {ASSIGNEE_STATUS_OPTIONS.map((statusOption) => (
                            <option key={statusOption.value} value={statusOption.value}>
                              {statusOption.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <hr />

                    <div className="mb-3">
                      <div className="fw-semibold mb-1">Description</div>
                      <div className="text-body-secondary">
                        {issueDetails.description || "-"}
                      </div>
                    </div>

                    <div className="row g-3">
                      <div className="col-12 col-lg-8">
                        <div className="card border">
                          <div className="card-body">
                            <div className="fw-semibold mb-2">Details</div>

                            <div className="row g-2 small">
                              <div className="col-12 col-md-6">
                                <div>
                                  <strong>Type:</strong> {issueDetails.type || "-"}
                                </div>
                                <div className="mt-2">
                                  <strong>Tags:</strong>{" "}
                                  {issueDetails.tags ? (
                                    <span className="badge text-bg-success ms-1">
                                      {issueDetails.tags}
                                    </span>
                                  ) : (
                                    "-"
                                  )}
                                </div>
                                <div className="mt-2">
                                  <strong>Story Points:</strong> {issueDetails.storyPoint ?? "-"}
                                </div>
                              </div>

                              <div className="col-12 col-md-6">
                                <div>
                                  <strong>Sprint:</strong> {issueDetails.sprint || "-"}
                                </div>
                                <div className="mt-2">
                                  <strong>Priority:</strong> {issueDetails.priority || "-"}
                                </div>
                                {assigneeDisplayName ? (
                                  <div className="mt-2">
                                    <strong>Assignee:</strong> {assigneeDisplayName}
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="col-12 col-lg-4">
                        <div className="card border">
                          <div className="card-body">
                            <div className="fw-semibold mb-2">Actions</div>

                            {saveErrorMessage ? (
                              <div className="alert alert-danger py-2" role="alert">
                                {saveErrorMessage}
                              </div>
                            ) : null}

                            <button
                              type="button"
                              className="btn btn-warning w-100 fw-semibold"
                              disabled={!hasStatusChanged || isSavingStatus}
                              onClick={handleStatusSave}
                            >
                              {isSavingStatus ? "Saving..." : "Save Updates"}
                            </button>

                            <Link
                              to="/assignee"
                              className="btn btn-outline-secondary w-100 mt-2"
                            >
                              Back to Dashboard
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>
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
