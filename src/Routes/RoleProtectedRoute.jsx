
// Route guard that enforces authentication and role access.
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getCurrentUserFromStorage, normalizeUserRole } from "../Utilities/sessionUtils";

const DEFAULT_HOME_BY_ROLE = {
  PROJECT_OWNER: "/owner",
  ASSIGNEE: "/assignee",
};

export default function RoleProtectedRoute({ allowedRoles = [], children }) {
  const user = getCurrentUserFromStorage();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const role = normalizeUserRole(user.role);
  const allowed = allowedRoles.map(normalizeUserRole);

  if (!allowed.includes(role)) {
    const fallback = DEFAULT_HOME_BY_ROLE[role] || "/home";
    return <Navigate to={fallback} replace />;
  }

  return children;
}
