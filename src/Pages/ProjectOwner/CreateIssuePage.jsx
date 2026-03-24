
// Page for creating a new issue under a selected project.
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { createIssue } from "../../api/itsApi";
import DashboardHeader from "../../components/DashboardHeader";
import DashboardSidebar from "../../components/DashboardSidebar";

import {
  fetchIssuesCreatedByUserId,
  fetchProjectsByOwnerId,
} from "../../Services/projectService";
import { fetchAllUsers } from "../../Services/userService";
import { showAppToast } from "../../Utilities/toastUtils";

const SUMMARY_REGEX = /^[A-Za-z0-9\s\-/.|]+$/;

const ISSUE_TYPES = ["BUG", "FEATURE", "TASK", "STORY", "EPIC", "SUBTASK"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED", "BLOCKED"];

const INITIAL_VALUES = {
  summary: "",
  type: "",
  project: "",
  description: "",
  priority: "",
  assignee: "",
  tags: "",
  storyPoint: "",
  sprint: "",
  status: "",
};

// Reads logged-in user data from local storage safely.
function getStoredUser() {
  try {
    const raw = localStorage.getItem("its_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Validates prime-number rule for story points.
function isPrime(n) {
  if (n <= 1) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

// Extracts backend/network error text with a fallback message.
function extractErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

// Validates form inputs and returns field-level errors.
function validateIssue(values) {
  const errors = {};

  const summary = (values.summary || "").trim();
  if (!summary) {
    errors.summary = "Summary is required";
  } else if (summary.length > 150) {
    errors.summary = "Summary must be at most 150 characters";
  } else if (!SUMMARY_REGEX.test(summary)) {
    errors.summary = "Only letters, numbers, spaces and -, /, |, . are allowed";
  }

  if (!values.type) errors.type = "Type is required";
  if (!values.project) errors.project = "Project is required";
  if (!values.priority) errors.priority = "Priority is required";
  if (!values.assignee) errors.assignee = "Assignee is required";

  const description = values.description || "";
  if (description.length > 500) {
    errors.description = "Description must be at most 500 characters";
  }

  const tags = values.tags || "";
  if (tags.length > 100) {
    errors.tags = "Tags must be at most 100 characters";
  }

  if (values.sprint) {
    if (!/^\d+$/.test(values.sprint)) {
      errors.sprint = "Sprint must contain numbers only";
    } else if (Number(values.sprint) < 1) {
      errors.sprint = "Sprint must be 1 or greater";
    }
  }

  if (values.storyPoint) {
    if (!/^\d+$/.test(values.storyPoint)) {
      errors.storyPoint = "Story Point must be numeric";
    } else {
      const storyPointNumber = Number(values.storyPoint);
      if (!isPrime(storyPointNumber)) {
        errors.storyPoint = "Story Point must be a prime number";
      }
    }
  }

  if (!values.status) errors.status = "Status is required";

  return errors;
}

export default function CreateIssuePage() {
  const navigate = useNavigate();
  const user = useMemo(() => getStoredUser(), []);

  const [values, setValues] = useState(INITIAL_VALUES);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [projects, setProjects] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [projectsCreatedCount, setProjectsCreatedCount] = useState(0);
  const [issuesCreatedCount, setIssuesCreatedCount] = useState(0);

  const errors = useMemo(() => validateIssue(values), [values]);
  const isValid = Object.keys(errors).length === 0;

  // Ensures only authenticated project owners can access this page.
  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }

    if (String(user.role || "").toUpperCase() !== "PROJECT_OWNER") {
      navigate("/assignee", { replace: true });
    }
  }, [navigate, user]);

  // Loads projects, owner stats, and eligible assignees for the form.
  useEffect(() => {
    if (!user?.userId) return;

    const ac = new AbortController();

    (async () => {
      setLoadingData(true);
      try {
        const [userProjects, createdIssues, users] = await Promise.all([
          fetchProjectsByOwnerId(user.userId, { signal: ac.signal }),
          fetchIssuesCreatedByUserId(user.userId, { signal: ac.signal }),
          fetchAllUsers({ signal: ac.signal }),
        ]);

        const allUsers = Array.isArray(users) ? users : [];
        const assigneeUsers = allUsers.filter(
          (item) => String(item.role || "").toUpperCase() === "ASSIGNEE"
        );

        setProjects(Array.isArray(userProjects) ? userProjects : []);
        setAssignees(assigneeUsers.length ? assigneeUsers : allUsers);
        setProjectsCreatedCount(Array.isArray(userProjects) ? userProjects.length : 0);
        setIssuesCreatedCount(Array.isArray(createdIssues) ? createdIssues.length : 0);
      } catch (error) {
        if (error?.name === "CanceledError") return;
        const message = extractErrorMessage(error, "Failed to load form values");
        showAppToast(message, "danger");
      } finally {
        setLoadingData(false);
      }
    })();

    return () => ac.abort();
  }, [user?.userId]);

  // Generic controlled input updater.
  function onFieldChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  // Marks a field as touched to control validation visibility.
  function onFieldBlur(event) {
    const { name } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  }

  // Restores form state to initial empty values.
  function onReset() {
    setValues(INITIAL_VALUES);
    setTouched({});
  }

  // Validates and submits a new issue to the backend.
  async function onSubmit(event) {
    event.preventDefault();

    const nextTouched = {
      summary: true,
      type: true,
      project: true,
      description: true,
      priority: true,
      assignee: true,
      tags: true,
      storyPoint: true,
      sprint: true,
      status: true,
    };

    setTouched(nextTouched);
    if (!isValid) return;

    try {
      setSubmitting(true);

      await createIssue({
        summary: values.summary.trim(),
        description: values.description.trim() || null,
        status: values.status,
        priority: values.priority,
        type: values.type,
        project: Number(values.project),
        assignee: Number(values.assignee),
        createdBy: Number(user.userId),
        sprint: values.sprint ? String(Number(values.sprint)) : null,
        storyPoint: values.storyPoint ? Number(values.storyPoint) : null,
        tags: values.tags.trim() || null,
      });

      showAppToast("Issue created successfully", "success");
      navigate("/owner", { replace: true });
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to create issue");
      showAppToast(message, "danger");
    } finally {
      setSubmitting(false);
    }
  }

  const sidebarUser = {
    name: user?.name || "Project Owner",
    email: user?.email || "",
    profile: user?.profile || "",
    projectsCreatedCount,
    issuesCreatedCount,
  };

  // Helper to show invalid state only after field interaction.
  const showInvalid = (field) => Boolean(touched[field] && errors[field]);

  return (
    <div className="d-flex min-vh-100 bg-light">
      <DashboardSidebar
        user={sidebarUser}
        activeNav="CREATE_ISSUE"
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
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h4 className="mb-0">Create Issue</h4>
            {loadingData ? (
              <div className="d-flex align-items-center gap-2 text-secondary small">
                <div
                  className="spinner-border spinner-border-sm"
                  role="status"
                  aria-hidden="true"
                />
                <span>Loading form data…</span>
              </div>
            ) : null}
          </div>

          <form onSubmit={onSubmit}>
            <div className="card shadow-sm">
              <div className="card-body">
                <div className="row g-3">
                  {/* Summary */}
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="summary">
                      Summary
                    </label>
                    <input
                      id="summary"
                      name="summary"
                      className={`form-control ${showInvalid("summary") ? "is-invalid" : ""}`}
                      value={values.summary}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                      maxLength={150}
                      placeholder="Enter summary"
                    />
                    {showInvalid("summary") ? (
                      <div className="invalid-feedback">{errors.summary}</div>
                    ) : null}
                  </div>

                  {/* Type */}
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="type">
                      Type
                    </label>
                    <select
                      id="type"
                      name="type"
                      className={`form-select ${showInvalid("type") ? "is-invalid" : ""}`}
                      value={values.type}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                    >
                      <option value="">Select type</option>
                      {ISSUE_TYPES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    {showInvalid("type") ? (
                      <div className="invalid-feedback">{errors.type}</div>
                    ) : null}
                  </div>

                  {/* Project */}
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="project">
                      Project
                    </label>
                    <select
                      id="project"
                      name="project"
                      className={`form-select ${showInvalid("project") ? "is-invalid" : ""}`}
                      value={values.project}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                      disabled={loadingData}
                    >
                      <option value="">Select project</option>
                      {projects.map((project) => (
                        <option key={project.projectId} value={project.projectId}>
                          {project.projectName}
                        </option>
                      ))}
                    </select>
                    {showInvalid("project") ? (
                      <div className="invalid-feedback">{errors.project}</div>
                    ) : null}
                  </div>

                  {/* Priority */}
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="priority">
                      Priority
                    </label>
                    <select
                      id="priority"
                      name="priority"
                      className={`form-select ${showInvalid("priority") ? "is-invalid" : ""}`}
                      value={values.priority}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                    >
                      <option value="">Select priority</option>
                      {PRIORITIES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    {showInvalid("priority") ? (
                      <div className="invalid-feedback">{errors.priority}</div>
                    ) : null}
                  </div>

                  {/* Description */}
                  <div className="col-12">
                    <label className="form-label" htmlFor="description">
                      Description
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      className={`form-control ${showInvalid("description") ? "is-invalid" : ""}`}
                      value={values.description}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                      maxLength={500}
                      placeholder="Enter description"
                      rows={4}
                    />
                    <div className="d-flex justify-content-between mt-1">
                      <div>
                        {showInvalid("description") ? (
                          <div className="text-danger small">{errors.description}</div>
                        ) : null}
                      </div>
                      <div className="text-body-secondary small">
                        {(values.description || "").length}/500
                      </div>
                    </div>
                  </div>

                  {/* Assignee */}
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="assignee">
                      Assignee
                    </label>
                    <select
                      id="assignee"
                      name="assignee"
                      className={`form-select ${showInvalid("assignee") ? "is-invalid" : ""}`}
                      value={values.assignee}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                      disabled={loadingData}
                    >
                      <option value="">Select assignee</option>
                      {assignees.map((assignee) => (
                        <option key={assignee.userId} value={assignee.userId}>
                          {assignee.name}
                        </option>
                      ))}
                    </select>
                    {showInvalid("assignee") ? (
                      <div className="invalid-feedback">{errors.assignee}</div>
                    ) : null}
                  </div>

                  {/* Tags */}
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="tags">
                      Tags
                    </label>
                    <input
                      id="tags"
                      name="tags"
                      className={`form-control ${showInvalid("tags") ? "is-invalid" : ""}`}
                      value={values.tags}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                      maxLength={100}
                      placeholder="Enter tags"
                    />
                    {showInvalid("tags") ? (
                      <div className="invalid-feedback">{errors.tags}</div>
                    ) : null}
                  </div>

                  {/* Sprint */}
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="sprint">
                      Sprint
                    </label>
                    <input
                      id="sprint"
                      name="sprint"
                      className={`form-control ${showInvalid("sprint") ? "is-invalid" : ""}`}
                      value={values.sprint}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                      placeholder="Enter sprint"
                      inputMode="numeric"
                    />
                    {showInvalid("sprint") ? (
                      <div className="invalid-feedback">{errors.sprint}</div>
                    ) : null}
                  </div>

                  {/* Story Point */}
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="storyPoint">
                      Story Point
                    </label>
                    <input
                      id="storyPoint"
                      name="storyPoint"
                      className={`form-control ${showInvalid("storyPoint") ? "is-invalid" : ""}`}
                      value={values.storyPoint}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                      placeholder="Enter story points"
                      inputMode="numeric"
                    />
                    {showInvalid("storyPoint") ? (
                      <div className="invalid-feedback">{errors.storyPoint}</div>
                    ) : null}
                  </div>

                  {/* Status */}
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="status">
                      Status
                    </label>
                    <select
                      id="status"
                      name="status"
                      className={`form-select ${showInvalid("status") ? "is-invalid" : ""}`}
                      value={values.status}
                      onChange={onFieldChange}
                      onBlur={onFieldBlur}
                    >
                      <option value="">Select status</option>
                      {STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    {showInvalid("status") ? (
                      <div className="invalid-feedback">{errors.status}</div>
                    ) : null}
                  </div>
                </div>

                <hr className="my-4" />

                <div className="d-flex flex-column flex-sm-row gap-2 justify-content-end">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={onReset}
                    disabled={submitting}
                  >
                    Reset
                  </button>
                  <button
                    type="submit"
                    className="btn btn-warning fw-semibold"
                    disabled={!isValid || submitting}
                  >
                    {submitting ? (
                      <span className="d-inline-flex align-items-center gap-2">
                        <span
                          className="spinner-border spinner-border-sm"
                          role="status"
                          aria-hidden="true"
                        />
                        Creating…
                      </span>
                    ) : (
                      "Create"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>

          {!isValid && Object.keys(touched).length > 0 ? (
            <div className="text-body-secondary small mt-2">
              Fix the highlighted fields to continue.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
