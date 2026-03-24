// Shared board constants and utility functions for issue grouping/filtering.
export const ISSUE_STATUS_TO_BOARD_COLUMN = {
  OPEN: "TO_DO",
  IN_PROGRESS: "DEVELOPMENT",
  RESOLVED: "TESTING",
  CLOSED: "COMPLETED",
};

export const ISSUE_BOARD_COLUMNS = [
  { key: "TO_DO", label: "TO DO", color: "#DA291C" },
  { key: "DEVELOPMENT", label: "DEVELOPMENT", color: "#ED8B00" },
  { key: "TESTING", label: "TESTING", color: "#00A9E0" },
  { key: "COMPLETED", label: "COMPLETED", color: "#43B02A" },
];

export const ASSIGNEE_STATUS_OPTIONS = [
  { label: "TO DO", value: "OPEN" },
  { label: "DEVELOPMENT", value: "IN_PROGRESS" },
  { label: "TESTING", value: "RESOLVED" },
  { label: "COMPLETED", value: "CLOSED" },
];

export function buildIssueSearchRegex(searchText) {
  const normalizedSearchText = (searchText || "").trim();
  if (!normalizedSearchText) return null;

  try {
    return new RegExp(normalizedSearchText, "i");
  } catch {
    return null;
  }
}

export function getUniqueNumberValues(values) {
  return Array.from(new Set(values));
}

export function excludeBlockedIssues(issues) {
  return (Array.isArray(issues) ? issues : []).filter(
    (issue) => String(issue.status || "").toUpperCase() !== "BLOCKED"
  );
}

export function groupIssuesByBoardColumn(issues) {
  const groupedIssues = {
    TO_DO: [],
    DEVELOPMENT: [],
    TESTING: [],
    COMPLETED: [],
  };

  for (const issue of issues) {
    const boardColumn = ISSUE_STATUS_TO_BOARD_COLUMN[String(issue.status || "").toUpperCase()];
    if (!boardColumn) continue;
    groupedIssues[boardColumn].push(issue);
  }

  return groupedIssues;
}
