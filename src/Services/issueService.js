// Issue-focused service helpers used by assignee flows.
import {
  getIssueById,
  getIssuesByAssignee,
  getUserById,
  updateIssueById,
} from "../api/itsApi";

export async function fetchIssuesAssignedToUser(userId, config) {
  return getIssuesByAssignee(userId, config);
}

export async function fetchIssueDetailsById(issueId, config) {
  return getIssueById(issueId, config);
}

export async function fetchUserDetailsById(userId, config) {
  return getUserById(userId, config);
}

export async function saveIssueUpdates(issueId, payload, config) {
  return updateIssueById(issueId, payload, config);
}
