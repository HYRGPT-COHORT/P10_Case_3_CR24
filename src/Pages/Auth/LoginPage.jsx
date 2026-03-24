
// Login page with client validation and role-based redirect.
import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../../Services/authService";
import { getApiErrorMessage } from "../../Utilities/sessionUtils";
import { showAppToast } from "../../Utilities/toastUtils";
import "../../styles/Auth.css";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normalizeRole(role) {
  return String(role || "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
}

function validatePassword(pw) {
  if (!pw) return "Password is required";
  if (pw.length < 8) return "Password must be at least 8 characters";
  if (!/[a-z]/.test(pw)) return "Password must include a lowercase letter";
  if (!/[A-Z]/.test(pw)) return "Password must include an uppercase letter";
  if (!/\d/.test(pw)) return "Password must include a number";
  if (!/[^\w\s]/.test(pw)) return "Password must include a special character";
  return "";
}

export default function LoginPage() {
  const navigate = useNavigate();

  const [values, setValues] = useState({
    email: "",
    password: "",
    role: "",
  });

  const [touched, setTouched] = useState({
    email: false,
    password: false,
    role: false,
  });

  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => {
    const e = {};

    if (!values.email) e.email = "Email is required";
    else if (!emailRegex.test(values.email)) e.email = "Enter a valid email";

    e.password = validatePassword(values.password);

    if (!values.role) e.role = "Role is required";

    return e;
  }, [values]);

  const isValid = !errors.email && !errors.password && !errors.role;

  function onChange(e) {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
  }

  function onBlur(e) {
    const { name } = e.target;
    setTouched((t) => ({ ...t, [name]: true }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setTouched({ email: true, password: true, role: true });
    if (!isValid) return;

    try {
      setSubmitting(true);

      // Backend login DTO is only { email, password }. Role is validated for UI but not sent.
      const loggedInUser = await loginUser({
        email: values.email.trim(),
        password: values.password,
      });

      // Persist user (adjust as needed; ideally store token if backend provides one)
      localStorage.setItem("its_user", JSON.stringify(loggedInUser));

      const selectedRole = normalizeRole(values.role);
      const actualRole = normalizeRole(loggedInUser?.role);

      if (actualRole && actualRole !== selectedRole) {
        throw new Error("Selected role does not match your account role");
      }

      if (selectedRole === "PROJECT_OWNER") {
        showAppToast("Login successful", "success");
        navigate("/owner", { replace: true });
      } else {
        showAppToast("Login successful", "success");
        navigate("/assignee", { replace: true });
      }
    } catch (err) {
      const message = getApiErrorMessage(err, "Login failed");
      showAppToast(message, "danger");
    } finally {
      setSubmitting(false);
    }
  }

  const show = (field) => touched[field] && errors[field];

  return (
    <div className="authPage">
      <header className="authHeader">Issue Tracking System</header>

      <main className="authWrap">
        <section className="authCard" aria-label="Login form">
          <div className="authCard__title">Login</div>

          <form className="authForm" onSubmit={onSubmit} noValidate>
            <label className="authLabel" htmlFor="email">
              Email address
            </label>
            <input
              className={`authInput ${show("email") ? "authInput--invalid" : ""}`}
              id="email"
              name="email"
              type="email"
              placeholder="Enter email"
              value={values.email}
              onChange={onChange}
              onBlur={onBlur}
              autoComplete="email"
              required
            />
            {show("email") ? <div className="authError">{errors.email}</div> : <div className="authError authError--spacer" />}

            <label className="authLabel" htmlFor="password">
              Password
            </label>
            <input
              className={`authInput ${show("password") ? "authInput--invalid" : ""}`}
              id="password"
              name="password"
              type="password"
              placeholder="Password"
              value={values.password}
              onChange={onChange}
              onBlur={onBlur}
              autoComplete="current-password"
              required
            />
            {show("password") ? (
              <div className="authError">{errors.password}</div>
            ) : (
              <div className="authError authError--spacer" />
            )}

            <label className="authLabel" htmlFor="role">
              Role:
            </label>
            <select
              className={`authInput ${show("role") ? "authInput--invalid" : ""}`}
              id="role"
              name="role"
              value={values.role}
              onChange={onChange}
              onBlur={onBlur}
              required
            >
              <option value="" disabled>
                Select your role
              </option>
              <option value="PROJECT_OWNER">Project Owner</option>
              <option value="ASSIGNEE">Assignee</option>
            </select>
            {show("role") ? <div className="authError">{errors.role}</div> : <div className="authError authError--spacer" />}

            <button className="authBtn" type="submit" disabled={!isValid || submitting}>
              {submitting ? "Logging in..." : "Login"}
            </button>

            <div className="authFooter">
              <span>Don't have an account? </span>
              <Link className="authLink" to="/signup">
                Signup
              </Link>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
