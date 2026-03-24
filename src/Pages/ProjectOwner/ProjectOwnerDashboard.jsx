
// Project owner dashboard for project, issue, and filter management.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import DashboardHeader from "../../components/DashboardHeader";
import DashboardSidebar from "../../components/DashboardSidebar";
import IssueBoard from "../../components/IssueBoard";
import DeleteConfirmModal from "../../components/DeleteConfirmModal";

import {
  deleteProjectById,
  fetchIssuesCreatedByUserId,
  fetchProjectIssuesByProjectId,
  fetchProjectsByOwnerId,
} from "../../Services/projectService";
import { fetchUserDetailsById } from "../../Services/userService";

const STATUS_TO_COLUMN = {
  OPEN: "TO_DO",
  IN_PROGRESS: "DEVELOPMENT",
  RESOLVED: "TESTING",
  CLOSED: "COMPLETED",
};

const COLUMNS = [
  { key: "TO_DO", label: "TO DO", color: "#DA291C" },
  { key: "DEVELOPMENT", label: "DEVELOPMENT", color: "#ED8B00" },
  { key: "TESTING", label: "TESTING", color: "#00A9E0" },
  { key: "COMPLETED", label: "COMPLETED", color: "#43B02A" },
];

// Converts backend YYYY-MM-DD date strings to DD-MM-YYYY for UI display.
function formatDDMMYYYY(isoDate) {
  if (!isoDate) return "";
  const s = String(isoDate);
  const [y, m, d] = s.split("-");
  if (!y || !m || !d) return s;
  return `${d}-${m}-${y}`;
}

// Creates a case-insensitive regex safely; returns null for invalid user input.
function safeRegex(query) {
  const q = (query || "").trim();
  if (!q) return null;
  try {
    return new RegExp(q, "i");
  } catch {
    return null;
  }
}

// Returns unique values while preserving insertion order.
function uniq(arr) {
  return Array.from(new Set(arr));
}

// Normalizes role names for robust role checks.
function normalizeRole(role) {
  return String(role || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
}

export default function ProjectOwnerDashboardPage() {
  const navigate = useNavigate();
  const user = useMemo(() => {
    const raw = localStorage.getItem("its_user");
    return raw ? JSON.parse(raw) : null;
  }, []);

  const [searchText, setSearchText] = useState("");
  const [activeNav, setActiveNav] = useState("DASHBOARD");
  const [deletingProject, setDeletingProject] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const selectedProject = useMemo(
    () => projects.find((p) => p.projectId === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const [issues, setIssues] = useState([]);
  const [projectsCreatedCount, setProjectsCreatedCount] = useState(0);
  const [issuesCreatedCount, setIssuesCreatedCount] = useState(0);

  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingIssues, setLoadingIssues] = useState(false);
  const [error, setError] = useState("");

  const usersCacheRef = useRef(new Map());
  const [usersTick, setUsersTick] = useState(0);

  // Guards this page so only authenticated project owners can access it.
  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    if (normalizeRole(user.role) !== "PROJECT_OWNER") {
      navigate("/assignee", { replace: true });
    }
  }, [user, navigate]);

  // Loads owner projects and issue counts on initial page load.
  useEffect(() => {
    if (!user?.userId) return;

    const ac = new AbortController();

    (async () => {
      setError("");
      setLoadingProjects(true);

      try {
        const [projList, createdIssues] = await Promise.all([
          fetchProjectsByOwnerId(user.userId, { signal: ac.signal }),
          fetchIssuesCreatedByUserId(user.userId, { signal: ac.signal }),
        ]);

        const projArr = Array.isArray(projList) ? projList : [];
        setProjects(projArr);
        setProjectsCreatedCount(projArr.length);
        setIssuesCreatedCount(Array.isArray(createdIssues) ? createdIssues.length : 0);

        if (projArr.length) setSelectedProjectId(projArr[0].projectId);
        else setSelectedProjectId(null);
      } catch (e) {
        if (e?.name === "CanceledError") return;
        setError(e?.message || "Failed to load projects");
      } finally {
        setLoadingProjects(false);
      }
    })();

    return () => ac.abort();
  }, [user?.userId]);

  // Loads issues for the selected project and excludes blocked issues.
  useEffect(() => {
    if (!selectedProjectId) {
      setIssues([]);
      return;
    }

    const ac = new AbortController();

    (async () => {
      setError("");
      setLoadingIssues(true);

      try {
        const list = await fetchProjectIssuesByProjectId(selectedProjectId, {
          signal: ac.signal,
        });

        const normalized = (Array.isArray(list) ? list : []).filter(
          (i) => String(i.status || "").toUpperCase() !== "BLOCKED"
        );

        setIssues(normalized);
      } catch (e) {
        if (e?.name === "CanceledError") return;
        setError(e?.message || "Failed to load issues");
      } finally {
        setLoadingIssues(false);
      }
    })();

    return () => ac.abort();
  }, [selectedProjectId]);

  // Builds a unique list of assignee IDs from currently loaded issues.
  const assigneeIds = useMemo(() => {
    return uniq(
      issues
        .map((i) => i.assignee)
        .filter((x) => x !== null && x !== undefined)
        .map((x) => Number(x))
    );
  }, [issues]);

  // Fetches missing user records for assignee IDs and caches them locally.
  useEffect(() => {
    if (!assigneeIds.length) return;

    const ac = new AbortController();
    const missing = assigneeIds.filter((id) => !usersCacheRef.current.has(id));
    if (!missing.length) return;

    (async () => {
      const results = await Promise.allSettled(
        missing.map((id) => fetchUserDetailsById(id, { signal: ac.signal }))
      );

      let updated = false;
      results.forEach((r, idx) => {
        const id = missing[idx];
        if (r.status === "fulfilled" && r.value) {
          usersCacheRef.current.set(id, r.value);
          updated = true;
        }
      });

      if (updated) setUsersTick((t) => t + 1);
    })();

    return () => ac.abort();
  }, [assigneeIds]);

  // Materializes the Map cache into a plain object for fast render lookups.
  const usersById = useMemo(() => {
    const obj = {};
    usersCacheRef.current.forEach((v, k) => (obj[k] = v));
    return obj;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usersTick]);

  // Applies assignee, priority, and text search filters to project issues.
  const filteredIssues = useMemo(() => {
    const rx = safeRegex(searchText);
    const q = (searchText || "").trim().toLowerCase();

    return issues.filter((it) => {
      if (assigneeFilter !== "ALL" && String(it.assignee) !== assigneeFilter) return false;
      if (priorityFilter !== "ALL" && String(it.priority || "").toUpperCase() !== priorityFilter)
        return false;

      if (!q) return true;
      const hay = `${it.summary || ""} ${it.description || ""}`;
      if (rx) return rx.test(hay);
      return hay.toLowerCase().includes(q);
    });
  }, [issues, searchText, assigneeFilter, priorityFilter]);

  // Groups filtered issues into board columns by mapped status.
  const issuesByColumn = useMemo(() => {
    const buckets = { TO_DO: [], DEVELOPMENT: [], TESTING: [], COMPLETED: [] };
    for (const it of filteredIssues) {
      const status = String(it.status || "").toUpperCase();
      const col = STATUS_TO_COLUMN[status];
      if (!col) continue;
      buckets[col].push(it);
    }
    return buckets;
  }, [filteredIssues]);

  // Builds sorted assignee dropdown options from cached user details.
  const assigneeOptions = useMemo(() => {
    const options = assigneeIds.map((id) => {
      const u = usersById[id];
      return { value: String(id), label: u?.name || `User #${id}` };
    });
    options.sort((a, b) => a.label.localeCompare(b.label));
    return options;
  }, [assigneeIds, usersById]);

  // Changes selected project and resets filters to avoid stale filtering state.
  function onProjectChange(e) {
    const id = Number(e.target.value);
    setSelectedProjectId(id);
    setAssigneeFilter("ALL");
    setPriorityFilter("ALL");
  }

  // Clears local session and sends user back to login.
  function logout() {
    localStorage.removeItem("its_user");
    navigate("/login", { replace: true });
  }

  // Navigates to the owner issue details page for a selected card.
  function onIssueOpen(issue) {
    if (!issue?.id) return;
    navigate(`/issues/${issue.id}`);
  }

  // Opens the delete confirmation modal.
  function openDeleteModal() {
    if (!selectedProjectId || deletingProject) return;
    setShowDeleteModal(true);
  }

  // Closes the delete confirmation modal.
  function closeDeleteModal() {
    setShowDeleteModal(false);
  }

  // Deletes the selected project and refreshes local dashboard state.
  async function onDeleteProject() {
    if (!selectedProjectId || deletingProject) return;

    setShowDeleteModal(false);

    try {
      setDeletingProject(true);
      setError("");

      await deleteProjectById(selectedProjectId);

      setProjects((prev) => {
        const prevArr = Array.isArray(prev) ? prev : [];
        const next = prevArr.filter((p) => p.projectId !== selectedProjectId);

        setProjectsCreatedCount(next.length);
        setSelectedProjectId(next.length ? next[0].projectId : null);

        return next;
      });

      setIssues([]);
      setAssigneeFilter("ALL");
      setPriorityFilter("ALL");
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to delete project");
    } finally {
      setDeletingProject(false);
    }
  }

  const startDate = formatDDMMYYYY(selectedProject?.startDate);
  const endDate = formatDDMMYYYY(selectedProject?.endDate);

  const invalidDateRange =
    selectedProject?.startDate && selectedProject?.endDate
      ? String(selectedProject.endDate).localeCompare(String(selectedProject.startDate)) < 0
      : false;

  const sidebarUser = {
    name: user?.name || "Project Owner",
    email: user?.email || "",
    profile: user?.profile || "",
    projectsCreatedCount,
    issuesCreatedCount,
  };

  const noProjects = !loadingProjects && projects.length === 0;

  return (
    <div className="d-flex min-vh-100 bg-light">
      <DashboardSidebar
        user={sidebarUser}
        activeNav={activeNav}
        onNav={(key) => {
          setActiveNav(key);
          if (key === "CREATE_PROJECT") navigate("/create-project");
          if (key === "CREATE_ISSUE") navigate("/create-issue");
          if (key === "DASHBOARD") navigate("/owner");
        }}
        onLogout={logout}
      />

      <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
        <div className="bg-white border-bottom">
          <DashboardHeader
            title="Issue Tracking System"
            searchValue={searchText}
            onSearchChange={setSearchText}
          />
        </div>

        <div className="container-fluid py-3 flex-grow-1" style={{ minWidth: 0 }}>
          {error ? (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          ) : null}

          {noProjects ? (
            <div className="text-center py-5">
              <h4 className="mb-3">No Projects Available!</h4>
              <Link className="btn btn-warning fw-semibold" to="/create-project">
                Create Project
              </Link>
            </div>
          ) : (
            <>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h5 className="mb-0">Project Dashboard</h5>

                {loadingProjects ? (
                  <div className="d-flex align-items-center gap-2 text-secondary small">
                    <div
                      className="spinner-border spinner-border-sm"
                      role="status"
                      aria-hidden="true"
                    />
                    <span>Loading projects…</span>
                  </div>
                ) : null}
              </div>

              <div className="card shadow-sm mb-3">
                <div className="card-body">
                  <div className="row g-3 align-items-end">
                    <div className="col-12 col-lg-6">
                      <label className="form-label">Project Name</label>
                      <select
                        className="form-select"
                        value={selectedProjectId || ""}
                        onChange={onProjectChange}
                        disabled={loadingProjects || deletingProject}
                      >
                        {projects.map((p) => (
                          <option key={p.projectId} value={p.projectId}>
                            {p.projectName}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Owner name + Delete button beside it */}
                    <div className="col-12 col-lg-6">
                      <label className="form-label mb-1">Project Owner Name</label>
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <div className="fw-semibold text-uppercase text-truncate" title={user?.name || ""}>
                          {user?.name || "-"}
                        </div>

                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={openDeleteModal}
                          disabled={!selectedProjectId || deletingProject || loadingProjects}
                          title="Delete selected project"
                        >
                          {deletingProject ? (
                            <span className="d-inline-flex align-items-center gap-2">
                              <span
                                className="spinner-border spinner-border-sm"
                                role="status"
                                aria-hidden="true"
                              />
                              Deleting…
                            </span>
                          ) : (
                            "Delete Project"
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="col-12">
                      <div className="text-body-secondary small">
                        Start Date: <strong>{startDate || "-"}</strong> {" | "} End Date:{" "}
                        <strong>{endDate || "-"}</strong>
                        {invalidDateRange ? (
                          <span className="text-danger ms-2">(invalid range)</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="col-12 col-lg-6">
                      <label className="form-label">Filter by Assignee</label>
                      <select
                        className="form-select"
                        value={assigneeFilter}
                        onChange={(e) => setAssigneeFilter(e.target.value)}
                        disabled={deletingProject}
                      >
                        <option value="ALL">All</option>
                        {assigneeOptions.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-12 col-lg-6">
                      <label className="form-label">Filter by Priority</label>
                      <select
                        className="form-select"
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                        disabled={deletingProject}
                      >
                        <option value="ALL">All</option>
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                        <option value="CRITICAL">CRITICAL</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {loadingIssues ? (
                <div className="d-flex align-items-center gap-2 text-secondary">
                  <div className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                  <div>Loading issues...</div>
                </div>
              ) : (
                <IssueBoard
                  columns={COLUMNS}
                  issuesByColumn={issuesByColumn}
                  usersById={usersById}
                  onIssueOpen={onIssueOpen}
                />
              )}
            </>
          )}
        </div>
      </div>

      <DeleteConfirmModal
        show={showDeleteModal}
        projectName={selectedProject?.projectName || `#${selectedProjectId}`}
        onConfirm={onDeleteProject}
        onCancel={closeDeleteModal}
        isLoading={deletingProject}
      />
    </div>
  );
}
