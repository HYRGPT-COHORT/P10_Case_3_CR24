
// Page for creating a new project with validation and owner selection.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import DashboardHeader from "../../components/DashboardHeader";
import DashboardSidebar from "../../components/DashboardSidebar";

import {
  createNewProject,
  fetchIssuesCreatedByUserId,
  fetchProjectsByOwnerId,
} from "../../Services/projectService";
import { showAppToast } from "../../Utilities/toastUtils";

const NAME_REGEX = /^[A-Za-z0-9\s\-/.|]+$/;

// Returns today's date in YYYY-MM-DD format for date input constraints.
function todayYYYYMMDD() {
  const d = new Date(); // local time
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// Reads logged-in user data from local storage safely.
function getStoredUser() {
  try {
    const raw = localStorage.getItem("its_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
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

// Validates project creation fields and returns field-level errors.
function validateForm(values) {
  const errors = {};
  const today = todayYYYYMMDD();

  const projectName = (values.projectName || "").trim();
  if (!projectName) {
    errors.projectName = "Project Name is required";
  } else if (projectName.length > 150) {
    errors.projectName = "Project Name must be at most 150 characters";
  } else if (!NAME_REGEX.test(projectName)) {
    errors.projectName = "Only letters, numbers, spaces and -, /, |, . are allowed";
  }

  if (!values.projectOwnerId) {
    errors.projectOwnerId = "Project Owner is required";
  }

  if (!values.startDate) {
    errors.startDate = "Project Start Date is required";
  } else if (values.startDate < today) {
    errors.startDate = "Start Date cannot be before today";
  }

  if (!values.endDate) {
    errors.endDate = "Project End Date is required";
  }

  if (values.startDate && values.endDate && values.endDate < values.startDate) {
    errors.endDate = "End Date must be on or after Start Date";
  }

  return errors;
}

export default function CreateProjectPage() {
  const navigate = useNavigate();
  const user = useMemo(() => getStoredUser(), []);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [formValid, setFormValid] = useState(false);
  const [startDateMin, setStartDateMin] = useState("");

  const [projectsCreatedCount, setProjectsCreatedCount] = useState(0);
  const [issuesCreatedCount, setIssuesCreatedCount] = useState(0);

  const formRef = useRef(null);
  const projectNameRef = useRef(null);
  const startDateRef = useRef(null);
  const endDateRef = useRef(null);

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

  // Loads sidebar stats for projects/issues created by the current owner.
  useEffect(() => {
    if (!user?.userId) return;

    const ac = new AbortController();

    (async () => {
      try {
        const [projects, issues] = await Promise.all([
          fetchProjectsByOwnerId(user.userId, { signal: ac.signal }),
          fetchIssuesCreatedByUserId(user.userId, { signal: ac.signal }),
        ]);

        setProjectsCreatedCount(Array.isArray(projects) ? projects.length : 0);
        setIssuesCreatedCount(Array.isArray(issues) ? issues.length : 0);
      } catch (error) {
        if (error?.name === "CanceledError") return;
      }
    })();

    return () => ac.abort();
  }, [user?.userId]);

  // Reads current form values from refs (uncontrolled form approach).
  function readFormValues() {
    return {
      projectName: projectNameRef.current?.value || "",
      projectOwnerId:
        user?.userId !== null && user?.userId !== undefined ? String(user.userId) : "",
      startDate: startDateRef.current?.value || "",
      endDate: endDateRef.current?.value || "",
    };
  }

  // Re-validates form and updates both errors and overall validity.
  function recomputeValidation() {
    const values = readFormValues();
    const errors = validateForm(values);
    setFieldErrors(errors);
    setFormValid(Object.keys(errors).length === 0);
    return { values, errors };
  }

  // Handles any input/select change and refreshes dependent validation state.
  function onAnyInputChange() {
    setStartDateMin(startDateRef.current?.value || "");
    recomputeValidation();
  }

  // Marks a field as touched so validation messages appear after interaction.
  function onFieldBlur(fieldName) {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    recomputeValidation();
  }

  // Validates and submits project creation payload to backend.
  async function onSubmit(event) {
    event.preventDefault();

    setTouched({
      projectName: true,
      projectOwnerId: true,
      startDate: true,
      endDate: true,
    });

    const { values, errors } = recomputeValidation();
    if (Object.keys(errors).length > 0) return;

    try {
      setSubmitting(true);

      await createNewProject({
        projectName: values.projectName.trim(),
        projectOwnerId: Number(values.projectOwnerId),
        startDate: values.startDate,
        endDate: values.endDate,
      });

      showAppToast("Project created successfully", "success");
      navigate("/owner", { replace: true });
    } catch (error) {
      const message = extractErrorMessage(error, "Failed to create project");
      showAppToast(message, "danger");
    } finally {
      setSubmitting(false);
    }
  }

  // Clears form and validation state.
  function onReset() {
    formRef.current?.reset();
    setTouched({});
    setFieldErrors({});
    setFormValid(false);
    setStartDateMin("");
  }

  const sidebarUser = {
    name: user?.name || "Project Owner",
    email: user?.email || "",
    profile: user?.profile || "",
    projectsCreatedCount,
    issuesCreatedCount,
  };

  // Helper to show invalid state only after field interaction.
  const showInvalid = (field) => Boolean(touched[field] && fieldErrors[field]);

  return (
    <div className="d-flex min-vh-100 bg-light">
      <DashboardSidebar
        user={sidebarUser}
        activeNav="CREATE_PROJECT"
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
            <h4 className="mb-0">Create Project</h4>
          </div>

          <form
            ref={formRef}
            onSubmit={onSubmit}
            onChange={onAnyInputChange}
            onInput={onAnyInputChange}
          >
            <div className="card shadow-sm">
              <div className="card-body">
                <div className="row g-3">
                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="projectName">
                      Project Name
                    </label>
                    <input
                      id="projectName"
                      ref={projectNameRef}
                      className={`form-control ${showInvalid("projectName") ? "is-invalid" : ""}`}
                      type="text"
                      maxLength={150}
                      placeholder="Enter project name"
                      onBlur={() => onFieldBlur("projectName")}
                    />
                    {showInvalid("projectName") ? (
                      <div className="invalid-feedback">{fieldErrors.projectName}</div>
                    ) : null}
                  </div>

                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="projectOwnerId">
                      Project Owner
                    </label>
                    <input
                      id="projectOwnerId"
                      className={`form-control ${showInvalid("projectOwnerId") ? "is-invalid" : ""}`}
                      type="text"
                      value={user?.name || ""}
                      readOnly
                      onBlur={() => onFieldBlur("projectOwnerId")}
                    />
                    {showInvalid("projectOwnerId") ? (
                      <div className="invalid-feedback">{fieldErrors.projectOwnerId}</div>
                    ) : null}
                  </div>

                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="startDate">
                      Project Start Date
                    </label>
                    <input
                      id="startDate"
                      ref={startDateRef}
                      className={`form-control ${showInvalid("startDate") ? "is-invalid" : ""}`}
                      type="date"
                      min={todayYYYYMMDD()}
                      onBlur={() => onFieldBlur("startDate")}
                    />
                    {showInvalid("startDate") ? (
                      <div className="invalid-feedback">{fieldErrors.startDate}</div>
                    ) : null}
                  </div>

                  <div className="col-12 col-lg-6">
                    <label className="form-label" htmlFor="endDate">
                      Project End Date
                    </label>
                    <input
                      id="endDate"
                      ref={endDateRef}
                      className={`form-control ${showInvalid("endDate") ? "is-invalid" : ""}`}
                      type="date"
                      min={startDateMin || undefined}
                      onBlur={() => onFieldBlur("endDate")}
                    />
                    {showInvalid("endDate") ? (
                      <div className="invalid-feedback">{fieldErrors.endDate}</div>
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
                    disabled={!formValid || submitting}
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

                {!formValid && Object.keys(touched).length > 0 ? (
                  <div className="text-body-secondary small mt-2">
                    Fix the highlighted fields to continue.
                  </div>
                ) : null}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
