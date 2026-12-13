# Two-day implementation plan

[Project overview](README.md) · [Acceptance checks](docs/TEST_PLAN.md)

**Target** — Deliver a working local application, a reproducible Docker Compose setup, automated tests, a readable Git history and a README that a reviewer can follow from a clean checkout.

The schedule assumes one developer and two eight-hour days. Times are estimates. The NestJS API, database migration and demo seed are implemented. Tests cover role permissions, project membership, task updates, comments, history, listing and dashboard queries on PGlite and PostgreSQL. Swagger, frontend development, Docker Compose and the final delivery rehearsal remain open.

## Day 1 — Prove the business rules through the API

| Budget | Work | Checkpoint |
| --- | --- | --- |
| 45 min | Check Git, Node and Docker Compose. Initialize one repository, add ignore rules and scaffold both apps. Define environment variables, a database health check and a minimal Compose stack. | The frontend can reach the API and the API can query PostgreSQL. |
| 1 h 15 min | Create the [PostgreSQL schema](docs/DATABASE.md) in a migration. Build repeatable demo data and a separate test database. | A clean migration succeeds, seeding twice preserves counts and the database rejects assignments outside the project. |
| 1 h 15 min | Implement login, session lookup, logout, role guards, validation and the common error response. Start the HTTP test suite. | A valid session works, logout invalidates it and a developer cannot create a project. |
| 1 h | Build project list, detail, create, edit and developer assignment. | A manager adds a developer. The developer can see the project and its members. |
| 1 h 30 min | Add task creation, metadata edits, assignment, scoped reads, filters, search, sorting and pagination. | A nonmember assignment fails. Two developers in one project receive different task lists. |
| 1 h 30 min | Implement comments, status transitions and transactional history. Write the transition and access tests as part of this work. | A developer completes a task in two steps. A manager can reopen it. Failed requests leave no events. |
| 45 min | Build scoped dashboard queries, check the [API contract](docs/API.md) against Swagger and run the backend suite. | Dashboard numbers match the seed table for both roles. |

**End-of-day check** — Demonstrate the complete task lifecycle through Swagger. Inspect the history rows and retry the same requests as another developer. Resolve access or data integrity failures before building on those endpoints.

## Day 2 — Connect the UI and rehearse delivery

| Budget | Work | Checkpoint |
| --- | --- | --- |
| 1 h | Build the shared layout, API client, session restoration, protected routes and login/logout screens. | Refresh keeps a valid session. Logout clears private data. |
| 1 h 15 min | Build the project list, detail page, progress display, create and edit forms, and member controls. | Managers can create projects and assign developers. Developers see their projects and personal progress. |
| 1 h 30 min | Build task search, filters, sorting, pagination, create/edit forms and member selection. | Filters survive navigation. The form lists only eligible assignees. |
| 1 h 15 min | Connect task detail, status actions, comments and history. | A status change refreshes the timeline. A rejected change leaves the displayed status intact. |
| 45 min | Connect dashboard metrics and project progress. Review loading, empty, error and mobile states across the [screens](docs/FRONTEND.md). | Both roles can navigate from a count to the matching task list. |
| 1 h | Finish the frontend and backend container builds, startup ordering, migration step and environment example. | A fresh Compose project starts and serves a deep link after a browser refresh. |
| 1 h 15 min | Run the [test and delivery checklist](docs/TEST_PLAN.md), fix failures, review the diff, finish setup instructions and the [AI log](docs/AI_USAGE.md). | A reviewer can follow the README and reproduce the demo and test results. |

## Suggested Git history

Make each commit when its change works. Include the related tests and documentation with the feature. Keep real development history and record fixes as they happen.

1. `docs: record requirements, design and acceptance criteria`
2. `chore: scaffold web and API services with PostgreSQL`
3. `feat(db): add schema migrations and repeatable demo data`
4. `feat(auth): add revocable sessions and role guards`
5. `feat(projects): manage projects and developer membership`
6. `feat(tasks): enforce assignments and filter visible tasks`
7. `feat(tasks): record status transitions and task comments`
8. `feat(dashboard): calculate scoped task counts and progress`
9. `feat(web): add sign-in, navigation and project screens`
10. `feat(web): add task workflows, activity and dashboard`
11. `chore: verify container startup and document local delivery`

## Keep the deadline realistic

- **Check Docker first.** The planning environment did not find `docker` on PATH. Verify `docker compose version` and a running engine before relying on Compose. If setup is delayed, continue with the UI contract and pure status tests while resolving it. Reserve a full Compose rehearsal before delivery.
- **Keep the interface small.** Use a task list, one shared task form and progress bars. Leave boards, drag-and-drop, notifications, file uploads, user registration and password recovery outside this assessment.
- **Protect review time.** If work slips, simplify styling and reuse forms. Preserve server authorization, audit records, automated tests, mobile usability and startup verification.
- **Record evidence as you go.** After each feature, run its checks and add any AI-assisted correction to the log. During handoff, distinguish completed checks from known gaps.
