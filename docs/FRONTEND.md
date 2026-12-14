# React workspace

[Two-day plan](../PLAN.md) · [API contract](API.md) · [Test plan](TEST_PLAN.md)

## Where to make a change

```text
frontend/
  public/                   App icon
  tests/                    Browser workflows
  src/
    main.tsx                React root, router and query provider
    App.tsx                 Session check and protected entry
    routes/                 URL to page mappings
    layouts/                Workspace, sidebar and top bar
    pages/                  Login, dashboard, lists and details
    components/
      auth/                 Sign-in illustration
      common/               Dialogs, pagination, filters, buttons and feedback
      dashboard/            Metrics, task breakdown and project progress
      projects/             Project form, members and progress indicators
      tasks/                Task form, list, details, comments and history
    hooks/                  Session access, queries and mutations
    services/               HTTP requests and query cache
    types/                  API shapes, priorities and statuses
    utils/                  Date formatting and local deadlines
    styles/                 Shared styles and feature-specific CSS
  .env.example              Local proxy configuration
  playwright.config.ts      Isolated browser test services
  vite.config.ts            Development and preview servers
```

For example, the [task details page](../frontend/src/pages/TaskDetailsPage.tsx) loads the task and chooses actions for the current role. [Comments](../frontend/src/components/tasks/Comments.tsx) and [status history](../frontend/src/components/tasks/StatusHistory.tsx) each fetch their own data. A successful write refreshes active resource queries. NestJS enforces access and transitions on every request.

## Routes and interactions

| Route | Shared experience | Manager controls |
| --- | --- | --- |
| `/login` | Email and password, validation, submitting state and a generic failed-login message | Same |
| `/dashboard` | Counts for projects, all tasks, pending, in progress, completed and overdue. Project progress bars include a percentage and completed/total text. | See team-wide figures and create a task |
| `/projects` | Search visible project names locally. Open a project and see progress. | Create a project |
| `/projects/:id` | Description, members, progress and a project-filtered task list | Edit project, manage members and create a task |
| `/tasks` | Search, status and priority filters, sort controls, pagination and a link to each task | Filter by developer and create tasks |
| `/tasks/:id` | Title, description, project, assignee, deadline, priority, status, created and updated timestamps, comments and history | Edit task fields, reassign and reopen |

Use the same project and task forms for create and edit. Show them in an accessible dialog or a full-screen mobile view. Keep the dashboard, projects, tasks and sign-out actions reachable on both small and large screens.

## Session and navigation

1. On load, request `GET /auth/me`. While it resolves, show a neutral loading screen. On a network failure, offer retry. On 401, send the user to login.
2. After login, restore a valid internal destination or open the dashboard. Hide manager-only actions and label developer views **My tasks** and **My progress**.
3. Link the project count to the projects page. Link each task count to the task list with the corresponding status or overdue filter. Keep query parameters when returning from task detail.
4. On successful logout or session expiry, clear cached private data and return to login. If logout fails, offer retry. A direct link to an inaccessible task shows a generic unavailable state.

## Forms and refresh behavior

- **Projects** — Require a project name and allow an optional description.
- **Members** — Managers can add developers to a project. Show assigned members on the detail page. If removal is blocked, link to the member's tasks so the manager can reassign them.
- **Permissions** — Use the authenticated account role for manager controls.
- **Tasks** — List only developers assigned to the selected project. Submit the selected member's ID. Clear the assignee when changing the project during creation. If no eligible developer exists, show a link to manage membership. Lock the project during editing.
- **Deadlines** — Accept local date and time, display the time zone and send an ISO timestamp. Highlight overdue deadlines in red and include an Overdue label for screen readers.
- **Status** — Show only valid next states. Send the displayed version and wait for server confirmation. On a stale edit, the API rejects the old version. Close the form and reopen it to load the refreshed task before retrying.
- **Comments and history** — Disable duplicate submissions. Keep failed comment drafts. Show author and time on each comment and actor, previous status, new status and time on each history entry.
- **Refresh** — After a task change, refresh task detail, lists, relevant project summaries and dashboard counts. Refresh history after status changes and comments after posting. Remove stale member options after membership edits.

## Reusable UI and accessibility

Build a shared page layout, form fields, status and priority badges, progress bar, task list, pagination and feedback components. Keep search and filter state in the URL. Reset pagination to page 1 after changing filters or sorting.

| State | Expected behavior |
| --- | --- |
| Loading | Preserve page structure, indicate loading and disable pending actions. |
| Empty | Distinguish a new project, no assigned work and no matching filters. Offer an appropriate next action. |
| Error | Keep entered data, show validation feedback and offer retry for recoverable failures. |
| Small screen | Stack dashboard cards, wrap controls and use task cards in place of wide tables. Keep deadlines and actions visible. |
| Keyboard and screen reader | Use labels, visible focus, keyboard-operable controls and text alongside colors. Restore focus after dialogs close. |
