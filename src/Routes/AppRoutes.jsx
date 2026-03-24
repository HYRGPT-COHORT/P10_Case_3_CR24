
// Central route map for public and role-protected pages.
import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import RoleProtectedRoute from "./RoleProtectedRoute";

import AssigneeDashboardPage from "../Pages/Assignee/AssigneeDashboardPage";
import AssigneeIssueDetailsPage from "../Pages/Assignee/AssigneeIssueDetailsPage";
import LoginPage from "../Pages/Auth/LoginPage";
import SignupPage from "../Pages/Auth/SignupPage";
import HomePage from "../Pages/Home/HomePage";

import CreateIssuePage from "../Pages/ProjectOwner/CreateIssuePage";
import CreateProjectPage from "../Pages/ProjectOwner/CreateProjectPage";
import EditIssuePage from "../Pages/ProjectOwner/EditIssuePage";
import IssueDetailsPage from "../Pages/ProjectOwner/IssueDetailsPage";
import ProjectOwnerDashboard from "../Pages/ProjectOwner/ProjectOwnerDashboard";

const OWNER_ROLES = ["PROJECT_OWNER"];
const ASSIGNEE_ROLES = ["ASSIGNEE"];

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      <Route
        path="/owner"
        element={
          <RoleProtectedRoute allowedRoles={OWNER_ROLES}>
            <ProjectOwnerDashboard />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/assignee"
        element={
          <RoleProtectedRoute allowedRoles={ASSIGNEE_ROLES}>
            <AssigneeDashboardPage />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/assignee/issues/:issueId"
        element={
          <RoleProtectedRoute allowedRoles={ASSIGNEE_ROLES}>
            <AssigneeIssueDetailsPage />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/create-project"
        element={
          <RoleProtectedRoute allowedRoles={OWNER_ROLES}>
            <CreateProjectPage />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/create-issue"
        element={
          <RoleProtectedRoute allowedRoles={OWNER_ROLES}>
            <CreateIssuePage />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/issues/:issueId"
        element={
          <RoleProtectedRoute allowedRoles={OWNER_ROLES}>
            <IssueDetailsPage />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/issues/:issueId/edit"
        element={
          <RoleProtectedRoute allowedRoles={OWNER_ROLES}>
            <EditIssuePage />
          </RoleProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}
