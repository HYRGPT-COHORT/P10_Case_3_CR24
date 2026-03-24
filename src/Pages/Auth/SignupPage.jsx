
// Signup page supporting optional upload and generated avatar URL.
import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../../Services/authService";
import { buildGeneratedAvatarUrl, createGeneratedAvatarSeed, getApiErrorMessage } from "../../Utilities/sessionUtils";
import { showAppToast } from "../../Utilities/toastUtils";
import "../../styles/Auth.css";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validatePassword(pw) {
  if (!pw) return "Password is required";
  if (pw.length < 8) return "Password must be at least 8 characters";
  if (!/[a-z]/.test(pw)) return "Password must include a lowercase letter";
  if (!/[A-Z]/.test(pw)) return "Password must include an uppercase letter";
  if (!/\d/.test(pw)) return "Password must include a number";
  if (!/[^\w\s]/.test(pw)) return "Password must include a special character";
  return "";
}

export default function SignupPage() {
  const navigate = useNavigate();
  const [generatedAvatarSeed, setGeneratedAvatarSeed] = useState(() => createGeneratedAvatarSeed());
  const [profileSource, setProfileSource] = useState("NONE"); // NONE | FILE | AVATAR

  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    profile: null, // File | null
    role: "",
  });

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    profile: false,
    role: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [profileFileName, setProfileFileName] = useState("");
  const generatedAvatarUrl = useMemo(
    () => buildGeneratedAvatarUrl(generatedAvatarSeed),
    [generatedAvatarSeed],
  );

  const errors = useMemo(() => {
    const e = {};

    if (!values.name.trim()) e.name = "Name is required";

    if (!values.email) e.email = "Email is required";
    else if (!emailRegex.test(values.email)) e.email = "Enter a valid email";

    e.password = validatePassword(values.password);

    if (profileSource === "NONE") {
      e.profile = "Please choose profile image or generate avatar";
    }

    
    if (!values.role) e.role = "Role is required";

    return e;
  }, [profileSource, values]);

  const isValid = !errors.name && !errors.email && !errors.password && !errors.profile && !errors.role;

  function onChange(e) {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
  }

  function onBlur(e) {
    const { name } = e.target;
    setTouched((t) => ({ ...t, [name]: true }));
  }

  function onProfileChange(e) {
    const file = e.target.files?.[0] || null;

    setTouched((t) => ({ ...t, profile: true }));
    setValues((v) => ({ ...v, profile: file }));
    setProfileFileName(file?.name || "");
    setProfileSource(file ? "FILE" : "NONE");
  }

  function onGenerateAvatar() {
    const seedBase = values.name.trim() || values.email.trim() || "user";
    setGeneratedAvatarSeed(createGeneratedAvatarSeed(seedBase));
    setTouched((t) => ({ ...t, profile: true }));
    setValues((v) => ({ ...v, profile: null }));
    setProfileFileName("");
    setProfileSource("AVATAR");
  }

  async function onSubmit(e) {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true, profile: true, role: true });
    if (!isValid) return;

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append("name", values.name.trim());
      formData.append("email", values.email.trim());
      formData.append("password", values.password);
      formData.append("role", values.role);

      if (profileSource === "FILE" && values.profile instanceof File) {
        formData.append("profile", values.profile);
      } else if (profileSource === "AVATAR") {
        formData.append("profile", generatedAvatarUrl);
        formData.append("profileUrl", generatedAvatarUrl);
      } else {
        throw new Error("Please choose profile image or generate avatar");
      }

      const data = await registerUser(formData);

      const successMessage = data?.message || "Account created successfully";
      showAppToast(successMessage, "success");
      setTimeout(() => navigate("/login"), 800);
    } catch (err) {
      const message = getApiErrorMessage(err, "Signup failed");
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
        <section className="authCard" aria-label="Signup form">
          <div className="authCard__title">Signup</div>

          <form className="authForm" onSubmit={onSubmit} noValidate>
            <label className="authLabel" htmlFor="name">Name</label>
            <input
              className={`authInput ${show("name") ? "authInput--invalid" : ""}`}
              id="name"
              name="name"
              type="text"
              placeholder="Enter name"
              value={values.name}
              onChange={onChange}
              onBlur={onBlur}
              autoComplete="name"
              required
            />
            {show("name") ? <div className="authError">{errors.name}</div> : <div className="authError authError--spacer" />}

            <label className="authLabel" htmlFor="email">Email address</label>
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

            <label className="authLabel" htmlFor="password">Password</label>
            <input
              className={`authInput ${show("password") ? "authInput--invalid" : ""}`}
              id="password"
              name="password"
              type="password"
              placeholder="Password"
              value={values.password}
              onChange={onChange}
              onBlur={onBlur}
              autoComplete="new-password"
              required
            />
            {show("password") ? <div className="authError">{errors.password}</div> : <div className="authError authError--spacer" />}

            <label className="authLabel" htmlFor="profile">Profile</label>
            <div className="authProfileRow">
              <input
                className="authInput authInput--file"
                id="profile"
                name="profile"
                type="file"
                accept="image/*"
                onChange={onProfileChange}
                onBlur={() => setTouched((t) => ({ ...t, profile: true }))}
              />
              <button
                className="authSecondaryBtn"
                type="button"
                onClick={onGenerateAvatar}
              >
                Generate avatar
              </button>
            </div>
            <div className="authAvatarPreview" aria-live="polite">
              <img
                className="authAvatarPreview__image"
                src={generatedAvatarUrl}
                alt="Generated avatar preview"
              />
              <div className="authAvatarPreview__content">
                <div className="authHint">
                  {profileFileName
                    ? `Selected file: ${profileFileName}`
                    : profileSource === "AVATAR"
                      ? "Generated avatar selected"
                      : "No profile selected"}
                </div>
                <div className="authHint authHint--muted">
                  Choose one option: upload file or generate avatar.
                </div>
              </div>
            </div>
            {show("profile") ? <div className="authError">{errors.profile}</div> : <div className="authError authError--spacer" />}

            <label className="authLabel" htmlFor="role">Role:</label>
            <select
              className={`authInput ${show("role") ? "authInput--invalid" : ""}`}
              id="role"
              name="role"
              value={values.role}
              onChange={onChange}
              onBlur={onBlur}
              required
            >
              <option value="" disabled>Select your role</option>
              <option value="PROJECT_OWNER">Project Owner</option>
              <option value="ASSIGNEE">Assignee</option>
            </select>
            {show("role") ? <div className="authError">{errors.role}</div> : <div className="authError authError--spacer" />}

            <button className="authBtn" type="submit" disabled={!isValid || submitting}>
              {submitting ? "Signing up..." : "Signup"}
            </button>

            <div className="authFooter">
              <span>Already have an account? </span>
              <Link className="authLink" to="/login">Login</Link>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
