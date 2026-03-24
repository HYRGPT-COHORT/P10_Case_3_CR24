
// Edit page for updating issue fields and persisting changes.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getIssueById, updateIssueById } from "../../api/itsApi";
import DashboardHeader from "../../components/DashboardHeader";
import DashboardSidebar from "../../components/DashboardSidebar";

import {
  fetchIssuesCreatedByUserId,
  fetchProjectsByOwnerId,
} from "../../Services/projectService";
import { fetchAllUsers } from "../../Services/userService";
import { showAppToast } from "../../Utilities/toastUtils";

const ISSUE_TYPES = ["BUG", "FEATURE", "TASK", "STORY", "EPIC", "SUBTASK"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED", "BLOCKED"];

const EMPTY_VALUES = {
  summary: "",
  project: "",
  type: "",
  priority: "",
  description: "",
  assignee: "",
  sprint: "",
  status: "",
  tags: "",
  storyPoint: "",
};

// Reads the logged-in user from local storage safely.
function getStoredUser() {
  try {
    const raw = localStorage.getItem("its_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Normalizes role names for reliable role comparisons.
function normalizeRole(role) {
  return String(role || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
}

// Extracts a user-friendly message from API/network errors.
function extractErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

// Maps backend issue DTO data into form field shape.
function mapIssueToValues(issue) {
  return {
    summary: issue?.summary || "",
    project: issue?.project ? String(issue.project) : "",
    type: issue?.type || "",
    priority: issue?.priority || "",
    description: issue?.description || "",
    assignee: issue?.assignee ? String(issue.assignee) : "",
    sprint: issue?.sprint ? String(issue.sprint) : "",
    status: issue?.status || "",
    tags: issue?.tags || "",
    storyPoint:
      issue?.storyPoint !== null && issue?.storyPoint !== undefined
        ? String(issue.storyPoint)
        : "",
  };
}

// Validates edit form fields and returns per-field errors.
function validate(values, _projects, assignees) {
  const errors = {};

  const summary = (values.summary || "").trim();
  if (!summary) errors.summary = "Summary is required";
  else if (summary.length < 5) errors.summary = "Summary must be at least 5 characters";
  else if (summary.length > 100) errors.summary = "Summary must be at most 100 characters";

  if (!values.project) errors.project = "Project is required";

  if (!values.type) errors.type = "Type is required";
  else if (!ISSUE_TYPES.includes(values.type))
    errors.type = "Type must be selected from the list";

  if (!values.priority) errors.priority = "Priority is required";
  else if (!PRIORITIES.includes(values.priority))
    errors.priority = "Priority must be selected from the list";

  const description = (values.description || "").trim();
  if (!description) errors.description = "Description is required";
  else if (description.length < 10)
    errors.description = "Description must be at least 10 characters";
  else if (description.length > 500)
    errors.description = "Description must be at most 500 characters";

  const assigneeIds = new Set((assignees || []).map((a) => String(a.userId)));
  if (!values.assignee) errors.assignee = "Assignee is required";
  else if (!assigneeIds.has(String(values.assignee)))
    errors.assignee = "Assignee must be selected from the list";

  if (!values.sprint) errors.sprint = "Sprint is required";
  else if (!/^\d+$/.test(values.sprint) || Number(values.sprint) < 1)
    errors.sprint = "Sprint must be a positive integer";

  if (!values.status) errors.status = "Status is required";
  else if (!STATUSES.includes(values.status))
    errors.status = "Status must be selected from the list";

  if (!values.storyPoint) errors.storyPoint = "Story Point is required";
  else if (!/^\d+$/.test(values.storyPoint) || Number(values.storyPoint) < 1)
    errors.storyPoint = "Story Point must be a positive integer";

  const tags = values.tags || "";
  if (tags) {
    const tagList = tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (tagList.some((tag) => typeof tag !== "string")) {
      errors.tags = "Each tag must be a string";
    }
  }

  return errors;
}
// It gets issue id from route params using useParams, so URL decides which issue to edit.
export default function EditIssuePage() {
  const navigate = useNavigate();
  const { issueId } = useParams();
  const user = useMemo(() => getStoredUser(), []);

  const [values, setValues] = useState(EMPTY_VALUES);
  const [initialValues, setInitialValues] = useState(EMPTY_VALUES);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [projectsCreatedCount, setProjectsCreatedCount] = useState(0);
  const [issuesCreatedCount, setIssuesCreatedCount] = useState(0);

  // Guards this page so only authenticated project owners can edit issues.
  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    if (normalizeRole(user.role) !== "PROJECT_OWNER") {
      navigate("/assignee", { replace: true });
    }
  }, [navigate, user]);

  // Loads issue details, owner project metadata, and assignee options.
  useEffect(() => {
    if (!user?.userId || !issueId) return;

    const ac = new AbortController();

    (async () => {
      setLoading(true);

      try {
        const [issue, userProjects, createdIssues, users] = await Promise.all([
          getIssueById(issueId, { signal: ac.signal }),
          fetchProjectsByOwnerId(user.userId, { signal: ac.signal }),
          fetchIssuesCreatedByUserId(user.userId, { signal: ac.signal }),
          fetchAllUsers({ signal: ac.signal }),
        ]);

        const allUsers = Array.isArray(users) ? users : [];
        const assigneeUsers = allUsers.filter(
          (item) => String(item.role || "").toUpperCase() === "ASSIGNEE"
        );

        const mappedValues = mapIssueToValues(issue);

        setProjects(Array.isArray(userProjects) ? userProjects : []);
        setAssignees(assigneeUsers.length ? assigneeUsers : allUsers);
        setProjectsCreatedCount(Array.isArray(userProjects) ? userProjects.length : 0);
        setIssuesCreatedCount(Array.isArray(createdIssues) ? createdIssues.length : 0);

        setValues(mappedValues);
        setInitialValues(mappedValues);
      } catch (loadError) {
        if (loadError?.name === "CanceledError") return;
        const message = extractErrorMessage(loadError, "Failed to load issue data");
        showAppToast(message, "danger");
      } finally {
        setLoading(false);
      }
    })();

    return () => ac.abort();
  }, [issueId, user?.userId]);

  // Resolves selected project name for read-only display field.
  const projectName = useMemo(() => {
    const p = (projects || []).find((x) => String(x.projectId) === String(values.project));
    return p?.projectName || "";
  }, [projects, values.project]);

  // Computes form validation state and per-field visibility helpers.
  const errors = useMemo(() => validate(values, projects, assignees), [values, projects, assignees]);
  const isValid = Object.keys(errors).length === 0;

  const showInvalid = (field) => Boolean(touched[field] && errors[field]);

  // Generic handler for controlled input updates.
  function onFieldChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  // Tracks touched state so validation messages appear after interaction.
  function onFieldBlur(event) {
    const { name } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  }

  // Restores form data to the original loaded issue values.
  function onReset() {
    setValues(initialValues);
    setTouched({});
  }

  // Validates and submits edited issue data to the backend.
  async function onSubmit(event) {
    event.preventDefault();

    setTouched({
      summary: true,
      type: true,
      priority: true,
      description: true,
      assignee: true,
      sprint: true,
      status: true,
      tags: true,
      storyPoint: true,
    });

    if (!isValid) return;

    try {
      setSubmitting(true);

      const payload = {
        summary: values.summary.trim(),
        project: Number(values.project),
        type: values.type,
        priority: values.priority,
        description: values.description.trim(),
        assignee: Number(values.assignee),
        sprint: String(Number(values.sprint)),
        status: values.status,
        tags: values.tags.trim() || null,
        storyPoint: Number(values.storyPoint),
      };

      await updateIssueById(issueId, payload);
      showAppToast("Issue updated successfully", "success");
      navigate(`/issues/${issueId}`);
    } catch (submitError) {
      const message = extractErrorMessage(submitError, "Failed to update issue");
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
              <li className="breadcrumb-item">
                <Link to={`/issues/${issueId}`} className="text-decoration-none text-warning">
                  Issue Details
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                Edit Issue
              </li>
            </ol>
          </nav>

          <div className="d-flex align-items-center justify-content-between mb-3">
            <h4 className="mb-0">Edit Issue</h4>
            <Link to={`/issues/${issueId}`} className="btn btn-outline-secondary btn-sm">
              Back
            </Link>
          </div>

          {loading ? (
            <div className="d-flex align-items-center gap-2 text-secondary">
              <div className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              <div>Loading issue data...</div>
            </div>
          ) : (
            <form onSubmit={onSubmit}>
              <div className="card shadow-sm">
                <div className="card-body">
                  <div className="row g-3">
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
                        maxLength={100}
                      />
                      {showInvalid("summary") ? (
                        <div className="invalid-feedback">{errors.summary}</div>
                      ) : null}
                    </div>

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

                    <div className="col-12 col-lg-6">
                      <label className="form-label" htmlFor="projectName">
                        Project
                      </label>
                      <input
                        id="projectName"
                        name="projectName"
                        className="form-control"
                        value={projectName || "Project"}
                        readOnly
                        disabled
                      />
                      <input type="hidden" name="project" value={values.project} />
                      {touched.project && errors.project ? (
                        <div className="text-danger small mt-1">{errors.project}</div>
                      ) : null}
                    </div>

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
                        rows={4}
                      />
                      {showInvalid("description") ? (
                        <div className="invalid-feedback">{errors.description}</div>
                      ) : null}
                    </div>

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
                        placeholder="tag1, tag2"
                      />
                      {showInvalid("tags") ? (
                        <div className="invalid-feedback">{errors.tags}</div>
                      ) : null}
                    </div>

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
                        inputMode="numeric"
                      />
                      {showInvalid("sprint") ? (
                        <div className="invalid-feedback">{errors.sprint}</div>
                      ) : null}
                    </div>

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
                        inputMode="numeric"
                      />
                      {showInvalid("storyPoint") ? (
                        <div className="invalid-feedback">{errors.storyPoint}</div>
                      ) : null}
                    </div>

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
                          Editing…
                        </span>
                      ) : (
                        "Edit"
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
