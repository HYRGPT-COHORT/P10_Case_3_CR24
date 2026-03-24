
// Assignee dashboard page showing assigned issues on the board.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import DashboardHeader from "../../components/DashboardHeader";
import DashboardSidebar from "../../components/DashboardSidebar";
import IssueBoard from "../../components/IssueBoard";

import {
  fetchIssuesAssignedToUser,
  fetchUserDetailsById,
} from "../../Services/issueService";

import {
  ISSUE_BOARD_COLUMNS,
  buildIssueSearchRegex,
  excludeBlockedIssues,
  getUniqueNumberValues,
  groupIssuesByBoardColumn,
} from "../../Utilities/issueBoardUtils";

import {
  clearCurrentUserFromStorage,
  getApiErrorMessage,
  getCurrentUserFromStorage,
} from "../../Utilities/sessionUtils";

// Filters issues by regex (if valid) or fallback text matching on summary/description.
function filterIssuesBySearchText(issues, searchText) {
  const searchRegex = buildIssueSearchRegex(searchText);
  const normalizedSearchText = (searchText || "").trim().toLowerCase();

  return (issues || []).filter((issue) => {
    if (!normalizedSearchText) return true;

    const searchableIssueText = `${issue?.summary || ""} ${issue?.description || ""}`;
    if (searchRegex) return searchRegex.test(searchableIssueText);

    return searchableIssueText.toLowerCase().includes(normalizedSearchText);
  });
}

export default function AssigneeDashboardPage() {
  const navigate = useNavigate();
  const currentUser = useMemo(() => getCurrentUserFromStorage(), []);

  const [searchText, setSearchText] = useState("");
  const [assignedIssues, setAssignedIssues] = useState([]);
  const [isLoadingIssues, setIsLoadingIssues] = useState(false);
  const [pageErrorMessage, setPageErrorMessage] = useState("");

  const userDirectoryCacheRef = useRef(new Map());
  const [userDirectoryVersion, setUserDirectoryVersion] = useState(0); // triggers re-render when cache updates

  // Guards page access by requiring an authenticated user.
  useEffect(() => {
    if (!currentUser) {
      navigate("/login", { replace: true });
    }
  }, [currentUser, navigate]);

  // Loads issues assigned to the current user.
  useEffect(() => {
    if (!currentUser?.userId) return;

    const abortController = new AbortController();

    (async () => {
      setIsLoadingIssues(true);
      setPageErrorMessage("");
      try {
        const fetchedIssues = await fetchIssuesAssignedToUser(currentUser.userId, {
          signal: abortController.signal,
        });
        setAssignedIssues(excludeBlockedIssues(fetchedIssues));
      } catch (error) {
        if (error?.name === "CanceledError") return;
        setPageErrorMessage(getApiErrorMessage(error, "Failed to load issues"));
      } finally {
        setIsLoadingIssues(false);
      }
    })();

    return () => abortController.abort();
  }, [currentUser?.userId]);

  // Collects unique assignee IDs so user details can be loaded for avatars/names.
  const assigneeIds = useMemo(
    () =>
      getUniqueNumberValues(
        (assignedIssues || [])
          .map((issue) => issue?.assignee)
          .filter((assigneeId) => assigneeId !== null && assigneeId !== undefined)
          .map((assigneeId) => Number(assigneeId))
      ),
    [assignedIssues]
  );

  // Fetches missing user records and stores them in a local cache.
  useEffect(() => {
    if (!assigneeIds.length) return;

    const abortController = new AbortController();
    const missingAssigneeIds = assigneeIds.filter(
      (assigneeId) => !userDirectoryCacheRef.current.has(assigneeId)
    );

    if (!missingAssigneeIds.length) return;

    (async () => {
      const results = await Promise.allSettled(
        missingAssigneeIds.map((assigneeId) =>
          fetchUserDetailsById(assigneeId, { signal: abortController.signal })
        )
      );

      let hasDirectoryUpdates = false;
      results.forEach((result, index) => {
        const assigneeId = missingAssigneeIds[index];
        if (result.status === "fulfilled" && result.value) {
          userDirectoryCacheRef.current.set(assigneeId, result.value);
          hasDirectoryUpdates = true;
        }
      });

      if (hasDirectoryUpdates) {
        setUserDirectoryVersion((v) => v + 1);
      }
    })();

    return () => abortController.abort();
  }, [assigneeIds]);

  // rebuild usersById whenever cache changes (via userDirectoryVersion)
  const usersById = useMemo(() => {
    const obj = {};
    userDirectoryCacheRef.current.forEach((userDetails, userId) => {
      obj[userId] = userDetails;
    });
    return obj;
  }, [userDirectoryVersion]);

  const filteredAssignedIssues = useMemo(
    () => filterIssuesBySearchText(assignedIssues, searchText),
    [assignedIssues, searchText]
  );

  const issuesByColumn = useMemo(
    () => groupIssuesByBoardColumn(filteredAssignedIssues),
    [filteredAssignedIssues]
  );

  // Opens issue details page for the selected issue card.
  function handleIssueOpen(issue) {
    if (!issue?.id) return;
    navigate(`/assignee/issues/${issue.id}`);
  }

  // Clears user session and redirects to login.
  function handleLogout() {
    clearCurrentUserFromStorage();
    navigate("/login", { replace: true });
  }

  const sidebarUser = {
    name: currentUser?.name || "Assignee",
    email: currentUser?.email || "",
    profile: currentUser?.profile || "",
  };

  const sidebarStats = [{ num: assignedIssues.length, label: "Issues\nAssigned" }];

  return (
    <div className="d-flex min-vh-100 bg-light">
      <DashboardSidebar
        user={sidebarUser}
        stats={sidebarStats}
        navItems={[]}
        activeNav=""
        onNav={() => {}}
        onLogout={handleLogout}
      />

      <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
        <div className="bg-white border-bottom">
          <DashboardHeader
            title="Issue Tracking System"
            searchValue={searchText}
            onSearchChange={setSearchText}
          />
        </div>

        <div className="container-fluid py-3 flex-grow-1" style={{ minWidth: 0 }}>
          {pageErrorMessage ? (
            <div className="alert alert-danger" role="alert">
              {pageErrorMessage}
            </div>
          ) : null}

          {isLoadingIssues ? (
            <div className="d-flex align-items-center gap-2 text-secondary">
              <div className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              <div>Loading issues...</div>
            </div>
          ) : (
            <IssueBoard
              columns={ISSUE_BOARD_COLUMNS}
              issuesByColumn={issuesByColumn}
              usersById={usersById}
              onIssueOpen={handleIssueOpen}
            />
          )}
        </div>
      </div>
    </div>
  );
}
