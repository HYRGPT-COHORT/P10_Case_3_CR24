# ITS — Issue Tracking System

A React-based Issue Tracking System (ITS) with role-based dashboards for **Project Owners** and **Assignees**. Project Owners can manage projects and issues end-to-end, while Assignees can view and update the status of issues assigned to them.

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | React 19 |
| Routing | React Router DOM 7 |
| HTTP Client | Axios |
| Styling | CSS Modules + plain CSS |
| UI Components | Bootstrap 5 + Bootstrap Icons |
| Testing | React Testing Library + Jest |
| Build Tool | Create React App (react-scripts 5) |

---

## Prerequisites

- **Node.js** 18 or later
- **npm** 9 or later
- Backend API server running at `http://localhost:8080`

---

## Getting Started

### 1. Install dependencies

```bash
cd its
npm install
```

### 2. Configure the API base URL (optional)

By default the app talks to `http://localhost:8080`.  
To override it, create a `.env` file in the `its/` folder:

```env
REACT_APP_API_BASE_URL=http://localhost:8080
```

### 3. Start the development server

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.  
The page hot-reloads on every save.

---

## Available Scripts

| Script | Description |
|---|---|
| `npm start` | Run the app in development mode |
| `npm test` | Launch tests in interactive watch mode |
| `npm run build` | Create an optimised production build in `build/` |
| `npm run eject` | Eject from Create React App (irreversible) |

---

## User Roles & Routes

| Role | Login Requirement | Landing Page |
|---|---|---|
| `PROJECT_OWNER` | Email + Password + Role | `/owner` |
| `ASSIGNEE` | Email + Password + Role | `/assignee` |

### Public Routes

| Path | Page |
|---|---|
| `/home` | Landing / home page |
| `/login` | Login form |
| `/signup` | Registration form (with profile image upload) |

### Project Owner Routes (role-guarded)

| Path | Page |
|---|---|
| `/owner` | Project Owner Dashboard — kanban board with project & issue filters |
| `/create-project` | Create a new project |
| `/create-issue` | Create a new issue |
| `/issues/:issueId` | Issue detail view |
| `/issues/:issueId/edit` | Edit an existing issue |

### Assignee Routes (auth-guarded)

| Path | Page |
|---|---|
| `/assignee` | Assignee Dashboard — kanban board of assigned issues with RegEx search |
| `/assignee/issues/:issueId` | Issue detail view with status update dropdown |

---

## Issue Board Columns

Issues are mapped to board columns by their backend status:

| Backend Status | Board Column | Colour |
|---|---|---|
| `OPEN` | TO DO | 🔴 `#DA291C` |
| `IN_PROGRESS` | DEVELOPMENT | 🟠 `#ED8B00` |
| `RESOLVED` | TESTING | 🔵 `#00A9E0` |
| `CLOSED` | COMPLETED | 🟢 `#43B02A` |



---

## Project Structure

```
its/
└── src/
    ├── api/
    │   ├── axiosClient.js          # Axios instance (baseURL, timeout, headers)
    │   └── itsApi.js               # Raw REST wrappers
    │
    ├── Services/
    │   ├── authService.js          # loginUser, registerUser
    │   ├── projectService.js       # fetchProjectsByOwnerId, createNewProject, …
    │   ├── userService.js          # fetchUserDetailsById, fetchAllUsers
    │   └── issueService.js         # fetchIssuesAssignedToUser, saveIssueUpdates, …
    │
    ├── Pages/
    │   ├── Auth/
    │   │   ├── LoginPage.jsx
    │   │   └── SignupPage.jsx
    │   ├── Home/
    │   │   └── HomePage.jsx
    │   ├── ProjectOwner/
    │   │   ├── ProjectOwnerDashboard.jsx
    │   │   ├── CreateProjectPage.jsx
    │   │   ├── CreateIssuePage.jsx
    │   │   ├── IssueDetailsPage.jsx
    │   │   └── EditIssuePage.jsx
    │   └── Assignee/
    │       ├── AssigneeDashboardPage.jsx
    │       └── AssigneeIssueDetailsPage.jsx
    │
    ├── components/
    │   ├── AppToastHost.jsx        # Global toast host (success/error notifications)
    │   ├── DashboardHeader.jsx     # Search bar + title
    │   ├── DashboardSidebar.jsx    # Profile, stats, navigation, logout
    │   ├── DeleteConfirmModal.jsx  # Styled confirmation modal for project deletion
    │   ├── IssueBoard.jsx          # 4-column kanban wrapper
    │   ├── IssueColumn.jsx         # Single column with header
    │   └── IssueCard.jsx           # Issue card with assignee avatar & priority badge
    │
    ├── Routes/
    │   └── AppRoutes.jsx           # Centralised route definitions & role guards
    │
    ├── Utilities/
    │   ├── sessionUtils.js         # localStorage helpers, resolveAssetUrl
    │   ├── issueBoardUtils.js      # Board column mapping, search regex builder
    │   └── toastUtils.js           # App-wide toast dispatcher helper
    │
    └── styles/
        ├── projectOwnerDashboard.module.css   # Shared CSS module (dashboard, cards, forms)
        ├── Auth.css                            # Login / Signup styles
        └── Home.css                            # Landing page styles
```

---

## Key Features

### Project Owner
- Create and manage projects
- Create issues with full metadata: type, priority, assignee, sprint, story points, tags, description
- Kanban board with filter by assignee and priority
- Edit and view full issue details

### Assignee
- View all issues assigned to the logged-in user
- RegEx-powered search across issue summary and description
- Update issue status via dropdown (TO DO → DEVELOPMENT → TESTING → COMPLETED)

### Shared
- Role-based route guards — users are redirected if they access the wrong dashboard
- Profile image resolved from backend (`http://localhost:8080/<path>`) with initials fallback
- AbortController used on all data-fetching effects to prevent memory leaks
- Global toast notifications for login, signup, create project, create issue, and update issue flows
- Styled confirmation modal for destructive actions (project deletion)

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `REACT_APP_API_BASE_URL` | `http://localhost:8080` | Base URL for all API calls and profile image resolution |

Create `.env` in the `its/` directory to override:

```env
REACT_APP_API_BASE_URL=http://your-api-host:port
```

---

## Backend API Expectations

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/users/login` | Login — returns user object with `profile` path |
| `POST` | `/api/users` | Signup — multipart form with profile image |
| `GET` | `/api/projects/owner/:id` | Projects by owner |
| `GET` | `/api/projects/:id/issues` | Issues for a project |
| `GET` | `/api/issues/:id` | Single issue |
| `POST` | `/api/issues` | Create issue |
| `PUT` | `/api/issues/:id` | Update issue |
| `GET` | `/api/issues/assignee/:id` | Issues assigned to a user |
| `GET` | `/api/users` | All users |
| `GET` | `/api/users/:id` | Single user |

The `profile` field returned at login must be a relative path (e.g. `/uploads/user-1.jpg`) or a full URL. The backend must serve uploaded files as static assets.
