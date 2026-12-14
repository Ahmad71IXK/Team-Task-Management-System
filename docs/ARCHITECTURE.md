# Architecture and business rules

[Plan](../PLAN.md) · [API](API.md) · [Tests](TEST_PLAN.md)

## Layered architecture

The system has three tiers. React handles presentation, NestJS runs the application logic and PostgreSQL stores the data. The backend is a modular monolith deployed as one application. The auth, users, projects, tasks and dashboard modules organize code by feature. Each feature uses the following layers as needed.

| Backend layer | Responsibility |
| --- | --- |
| HTTP | Guards check identity and roles. Validation pipes check DTOs. Controllers call services and return HTTP responses. |
| Business logic | Services enforce resource permissions and workflow rules and manage transactions. |
| Data access | TypeORM repositories and reusable queries load and persist entities. Apply the service's visibility rules before filtering, counting or paging. |

For example, a task status request goes from the controller to the task service. The service checks the current assignment and transition, then uses repositories within one transaction to update the task and insert its history event. Controllers never query the database directly.

## Deployment

```mermaid
flowchart LR
    Browser[Browser] --> Web[React app served by Nginx]
    Web -->|/api| API[NestJS REST API]
    API -->|TypeORM| DB[(PostgreSQL)]
```

- **Frontend** — React Router handles navigation. TanStack Query owns server data. Keep filters in the URL and form drafts in local state.
- **Development and delivery** — Vite proxies `/api` locally. In Compose the web container serves the built app, proxies `/api` and falls back to the SPA for browser routes. Start the API after database readiness and successful migrations. Enable demo seeding explicitly.
- **Configuration** — See [the environment template](../backend/.env.example) for database, port, origin and session settings. The [Compose template](../.env.example) configures a local stack. Only the migration job receives `DEMO_PASSWORD` for optional demo seeding. The API trusts one proxy hop in Compose, where Nginx replaces forwarded client addresses. Standalone deployments ignore forwarded addresses by default. Keep secrets out of Git, logs, frontend bundles and example values.

## Permissions

The assessment defines two roles. The table records the access rules implemented in the API and reflected in React.

| Action | Manager | Developer |
| --- | --- | --- |
| View projects and members | All projects | Projects they belong to |
| Create or edit a project, manage membership | Yes | No |
| Browse the developer directory | Yes | No |
| View tasks, comments and status history | All tasks | Assigned tasks only |
| Create tasks, edit task fields or reassign | Yes | No |
| Comment or update status | All tasks, subject to transition rules | Assigned tasks, subject to transition rules |
| Reopen completed tasks | Yes | No |
| View dashboard | All projects and tasks | Member projects and own tasks |

A developer's update actions are status changes and comments. A manager owns title, description, priority, deadline and assignee. Each task stays in its original project. Registration, changing account roles and deleting projects or tasks are outside the brief.

Apply the same task scope to individual reads, writes, nested collections, search results, pagination totals and dashboard counts. Project membership alone never grants access to another developer's task. Look up the actor from the session and reject unexpected request fields during validation.

## Data model

The [PostgreSQL design](DATABASE.md) maps users, projects and tasks to seven tables, including sessions, membership, comments and status history. Each task references a specific project membership. Removing a member requires reassigning all of their tasks first, including completed work.

Only Developer accounts can be assigned to projects. On task creation and reassignment, the API verifies both the developer role and membership in the selected project. The database enforces the [membership constraint](DATABASE.md#integrity-checks).

## Status and history

| Current | Requested | Allowed actor |
| --- | --- | --- |
| To Do (`TODO`) | In Progress (`IN_PROGRESS`) | Manager or assignee |
| In Progress | To Do or Done (`DONE`) | Manager or assignee |
| Done | In Progress | Manager only |

Creation establishes the initial state. Every subsequent change creates one event. Reject all other transitions, including To Do directly to Done and unchanged status. Reopening returns a task to In Progress.

1. Begin a transaction and lock the visible task row for update. Recheck assignment after acquiring the lock.
2. Check the client's version against the stored version and validate the transition against the current status and actor.
3. Update the status, increment the version and set `updated_at`. Insert the history row using the stored previous status, new status, authenticated actor, new version and the same timestamp.
4. Commit both writes together. An insert failure rolls back the task change. A stale client receives a conflict and must reload.

Manager edits also check and increment the version. Authorize comment writes against the current assignment in a transaction. Comments have their own timestamps and leave task version and status history unchanged.

## Dashboard definitions

Compute all counts from the same visible task set. Include visible projects with no tasks. Use the same definitions on project cards, detail pages, the dashboard and list filters.

| Metric | Definition |
| --- | --- |
| Total projects | Count of visible projects, including empty ones |
| Total tasks | Count of visible tasks |
| Pending, in progress, completed | Counts of `TODO`, `IN_PROGRESS` and `DONE` respectively |
| Overdue | `deadline < now` and status differs from `DONE`. This overlaps pending or in-progress work. |
| Project progress | Round `100 × completed / total` to the nearest integer within each project. Use 0% when total is zero. |

Developer progress is personal and must be labelled **My progress**. The manager sees project-wide completion. Compare deadlines as instants and display them in the browser's local time zone.

## Authentication and request handling

- Hash passwords with Argon2id. Issue a random opaque session token, persist only its hash and expiry, and send it in an HttpOnly, SameSite=Lax cookie. Enable Secure over HTTPS. Explicitly configure local HTTP for the demo.
- Require the configured application origin on browser writes, including login and logout. Keep the browser and API on one origin. Rate-limit login attempts and use a generic credentials error.
- Protect application endpoints by default. Expiry and logout invalidate access on the server. Clear the cookie on logout. Restrict Swagger to the development/demo environment.
- Validate and bound inputs, use bound query parameters, map sorting to allowed columns, render plain text and return explicit response fields. A central exception filter handles expected errors and hides stack traces, SQL details and credentials.
