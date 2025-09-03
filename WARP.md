# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

Project overview
- Stack: React 19 + Vite + TypeScript (frontend) with Convex (TypeScript) as the backend, using @convex-dev/auth for authentication.
- Monorepo-style single app: frontend src/* and backend convex/* live in the same repo. The client calls Convex functions via the generated convex/_generated/api module.
- Auth: Password and Anonymous providers are enabled; HTTP routes are wired through convex/http.ts with routes registered in convex/router.ts.

Common commands
- Install deps
  - npm install
- Run in development (frontend + backend concurrently)
  - npm run dev
  - Frontend only: npm run dev:frontend
  - Backend only: npm run dev:backend
- Build frontend
  - npm run build
- Typecheck/lint pass and regeneration
  - npm run lint
  - Notes: This script performs several steps: typecheck convex and app TS configs (-noEmit), runs convex dev --once to ensure generated APIs are up to date, then runs vite build. It’s a “strict check + generate + build” gate, not just an ESLint run.
- Tests
  - No test tooling or scripts are defined in package.json. Single-test execution is not applicable at this time.

Environment and configuration
- Convex URL: The frontend reads the backend URL from import.meta.env.VITE_CONVEX_URL (see src/main.tsx). Ensure this is set (e.g., via an .env file or your shell) to reach your Convex deployment during dev and build.
- Deployment: README indicates this repo is connected to the Convex deployment named “outstanding-meadowlark-320”.

Architecture overview
- Frontend (src/*)
  - Entry: src/main.tsx creates a ConvexReactClient using VITE_CONVEX_URL and wraps the app in ConvexAuthProvider.
  - App gating: src/App.tsx uses <Authenticated>/<Unauthenticated> from convex/react to conditionally render:
    - Authenticated: either <Dashboard user={...}/> or <UserSetup/> based on whether an application user exists.
    - Unauthenticated: <SignInForm/> with sign-out via <SignOutButton/> when logged in.
  - Dashboard: src/components/Dashboard.tsx implements tabbed navigation (meetings, tasks, calendar, optional admin) and fetches data using useQuery against api.meetings.* and api.tasks.*.
  - Admin/Mediator: src/components/MediatorPanel.tsx exposes admin flows for mediators (creating tasks, updating task status, viewing users and meetings). It calls api.tasks.createTask and api.tasks.updateTaskStatus via useMutation and reads users/meetings/tasks via useQuery.

- Backend (convex/*)
  - Data model (convex/schema.ts):
    - users: name, email, role (mediator|council_member), isActive. Indexed by email.
    - meetings: title, date, status (scheduled|in_progress|completed), mediatorId, attendees[], memo?, createdAt. Indexed by date.
    - tasks: title, description?, assignedTo, assignedBy, meetingId, priority (low|medium|high), status (pending|completed|strike), dueDate?, completedAt?, strikes, createdAt. Indexed by assignedTo, meetingId, status, dueDate.
    - accords: title, description, meetingId, proposedBy, status (proposed|approved|rejected), votes[{userId,vote,timestamp}], createdAt. Indexed by meetingId.
    - taskHistory: taskId, action (created|completed|strike|reassigned), performedBy, previousStatus?, newStatus, notes?, timestamp. Indexed by taskId.
  - Auth (convex/auth.ts, convex/auth.config.ts):
    - Uses convexAuth with Password and Anonymous providers. loggedInUser returns the Convex auth user document when present.
    - auth.config.ts uses CONVEX_SITE_URL for provider domain registration.
  - Users (convex/users.ts):
    - getCurrentUser maps the Convex auth user to an application user by matching email in users table.
    - getAllUsers requires authentication and returns active users.
    - createUser and updateUserRole require mediator role.
  - Meetings (convex/meetings.ts):
    - getAllMeetings/getMeetingById hydrate mediator and attendee user docs.
    - createMeeting/updateMeetingStatus/updateMeetingMemo restricted to mediators.
  - Tasks (convex/tasks.ts):
    - Retrieval queries enrich tasks with assignedTo, assignedBy, meeting.
    - createTask requires mediator role and writes taskHistory.
    - updateTaskStatus requires mediator role, updates status, increments strikes, and appends taskHistory.
    - getTasksCalendarView filters by date range and optional user.
  - Accords (convex/accords.ts):
    - getAccordsByMeeting returns accords with user details on votes.
    - createAccord requires authentication; updateAccordStatus requires mediator.
    - voteOnAccord upserts the caller’s vote.
  - HTTP wiring (convex/router.ts, convex/http.ts):
    - router.ts instantiates httpRouter().
    - http.ts attaches auth HTTP routes and exports the router. User-defined routes should be added in router.ts (README note).

Repo-specific rules and guidelines (from .cursor/rules/convex_rules.mdc)
- Convex function style
  - Always use the “new function syntax” (query/mutation/action/internal* with args, returns, and handler) and include argument and return validators. If a function returns nothing, use returns: v.null().
  - Use file-based routing; public functions in convex/<file>.ts register as api.<file>.<fn>.
  - Call other Convex functions with ctx.runQuery/ctx.runMutation/ctx.runAction and pass typed FunctionReferences from the generated api/internal objects (do not pass raw functions).
- Query and index usage
  - Prefer withIndex over filter; define indexes in schema and query in the indexed order. Use .order('asc'|'desc') as needed.
- HTTP endpoints
  - Define in convex/http.ts with httpAction and register paths on an httpRouter (split router.ts from http.ts in this repo to protect auth routes from edits).

Notes and caveats
- Tests are not configured. If you introduce a test runner, add corresponding scripts (e.g., test, test:watch) and document single-test invocation patterns here.
- The README states the frontend is in an app directory, but the current code uses src/* under the repository root.

