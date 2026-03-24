
// Low-level API wrappers mapped to backend REST endpoints.
import { axiosClient } from "./axiosClient";

export async function getUserProjects(userId, config) {
  const res = await axiosClient.get(`/api/users/${userId}/projects`, config);
  // ApiResponseDTO<List<ProjectResponseDTO>>
  return res.data?.data || [];
}

export async function getProjectIssues(projectId, config) {
  const res = await axiosClient.get(`/api/projects/${projectId}/issues`, config);
  // ApiResponseDTO<List<IssueResponseDTO>>
  return res.data?.data || [];
}

export async function getUserIssuesCreated(userId, config) {
  const res = await axiosClient.get(`/api/users/${userId}/issues`, config);
  // ApiResponseDTO<List<IssueResponseDTO>>
  return res.data?.data || [];
}

export async function getUserById(userId, config) {
  const res = await axiosClient.get(`/api/users/${userId}`, config);
  // UserResponseDTO (NOT wrapped)
  return res.data;
}

export async function getUsers(config) {
  const res = await axiosClient.get("/api/users", config);
  const payload = res.data?.data ?? res.data;
  return Array.isArray(payload) ? payload : [];
}

export async function createProject(payload, config) {
  const res = await axiosClient.post("/api/projects", payload, config);
  return res.data?.data ?? res.data;
}

export async function createIssue(payload, config) {
  const res = await axiosClient.post("/api/issues", payload, config);
  return res.data?.data ?? res.data;
}

export async function getIssueById(issueId, config) {
  const res = await axiosClient.get(`/api/issues/${issueId}`, config);
  return res.data?.data ?? res.data;
}

export async function updateIssueById(issueId, payload, config) {
  const res = await axiosClient.put(`/api/issues/${issueId}`, payload, config);
  return res.data?.data ?? res.data;
}

export async function getIssuesByAssignee(assigneeId, config) {
  const res = await axiosClient.get(`/api/issues/assignee/${assigneeId}`, config);
  return res.data?.data ?? [];
}


export async function deleteProjectById(projectId, config) {
  const res = await axiosClient.delete(`/api/projects/${projectId}`, config);
  // your controller returns ApiResponseDTO<Void>
  return res.data;
}