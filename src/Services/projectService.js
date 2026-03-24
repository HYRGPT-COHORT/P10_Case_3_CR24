// Project owner service helpers for projects and related issues.
import {
  createProject,
  getProjectIssues,
  getUserIssuesCreated,
  getUserProjects,
  deleteProjectById as apiDeleteProjectById,
} from "../api/itsApi";

export async function fetchProjectsByOwnerId(ownerId, config) {
  return getUserProjects(ownerId, config);
}

export async function fetchProjectIssuesByProjectId(projectId, config) {
  return getProjectIssues(projectId, config);
}

export async function fetchIssuesCreatedByUserId(userId, config) {
  return getUserIssuesCreated(userId, config);
}

export async function createNewProject(projectPayload, config) {
  return createProject(projectPayload, config);
}


export async function deleteProjectById(projectId, config) {
  return apiDeleteProjectById(projectId, config);
  
}