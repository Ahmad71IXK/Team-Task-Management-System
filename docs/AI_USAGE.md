# AI usage log

[Plan](../PLAN.md) · [Design decisions](ARCHITECTURE.md) · [Verification](TEST_PLAN.md)

## Planning session

**Tool** — OpenAI Codex

**Request summary** — Turn the supplied Team Task Management System assessment into a two-working-day plan and create Markdown files only. Personal details from the forwarded email have been left out.

**Work performed** — Inspected the existing workspace, divided the assessment into milestones, proposed an application design and mapped business rules to acceptance checks. A second Codex review examined ambiguous permissions, status transitions and assignment constraints.

| Planning decision | Reason | Verification still needed |
| --- | --- | --- |
| React with Vite, NestJS and PostgreSQL | One TypeScript application stack and one database fit the time budget. | Build both apps and rehearse Compose startup. |
| Developers change status and add comments on assigned tasks | The brief allows updates but reserves assignment for managers. This choice limits changes to other task fields. | Review the interpretation and run A2–A4. |
| Developer progress uses assigned tasks only | Project-wide totals could reveal work outside the developer's scope. | Compare all three dashboard views in D1. |
| Composite membership constraint and transactional history | A membership change or failed history insert could otherwise leave inconsistent data. | Run P2–P3 and S3–S4 against PostgreSQL. |

**Environment** — Docker was absent from the local PATH. The backend image was later tested with a temporary Docker engine in WSL. The full Docker Compose rehearsal remains open.

**Planning scope** — The initial planning session produced documentation only.

## Scope review

The follow-up review limited the plan to the assessment. Codex removed out-of-scope fields and workflows from the schema, API, interface and tests. The [database design](DATABASE.md) keeps the composite membership constraint to enforce valid task assignments. Check P4 verifies this directly in PostgreSQL during implementation.

## Schema implementation

The user asked Codex to create the database schema and entities using the accepted NestJS feature hierarchy and normalization rules. Codex implemented seven TypeORM entities, PostgreSQL enums, a reversible migration and tests. The membership key prevents a task from referencing a developer outside its project.

The first test expected SQLSTATE `23503` for both an invalid assignment and a restricted deletion. PGlite reported `23001` for the deletion. The corrected test checks each code and the specific constraint. An npm audit also prompted a TypeORM upgrade and a switch to its public `DataSourceOptions` type. The backend build and database tests passed via `npm test`. A standalone PostgreSQL run and human review remain open.

## NestJS initialization, seed and authorization

The user selected application startup, demo data and authentication with authorization. Codex implemented a global session guard, a manager-only developer directory, reusable visibility queries and an explicit transactional seed. The seed skips a completed run to preserve changes to demo projects and passwords.

The NestJS integration tests use Supertest and PGlite. They exercise invalid login, origin and role rejection, expiration, replay after logout, rate limiting and visibility for two developers on one project. The compiled migration and seed commands were also run against an isolated PGlite instance. The second seed reported no changes. Project and task endpoints still need to apply these queries and enforce their write rules.

## Project, task and dashboard implementation

The user selected project management, task management, comments, status rules, activity history and dashboard statistics. Codex implemented these in the existing NestJS modules and added HTTP tests for both roles. The [API reference](API.md) includes an example from assignment to reopening.

- **Access and progress** — Scope tasks to the signed-in developer before counting, sorting or paging. Applying that scope in the project join keeps empty projects visible. Tests compared all three demo dashboards with the seed expectations.
- **Concurrent writes** — Lock the visible task row, check the version, and save the status and event together. A test intentionally blocked history inserts and verified that the task retained its original status, version and timestamp.
- **Issue and correction** — The first competing requests on PGlite produced a connection error because its socket accepts only one connection. The same test passed on PostgreSQL. The test harness now limits the PGlite pool to one and uses multiple connections for PostgreSQL.
- **Verification** — Running `npm test` in `backend/` passed 22 checks under PGlite and again with `TEST_POSTGRES_URL` pointing to an isolated PostgreSQL 17.12 server. Competing edits returned 200 and 409 with one recorded change. Human review and the browser rehearsal remain pending.

## OpenAPI, backend review and Docker

The user selected Swagger documentation, a backend code review and the backend Dockerfile. Codex added NestJS OpenAPI metadata for the public payloads and cookie-based sessions, reviewed the handlers and built a multi-stage image. The image runs as a non-root user and uses an explicit migration step. Production disables the documentation routes.

The review reproduced a JSON parser error that included request text. The exception filter now returns a fixed message, covered by an HTTP test. The project detail query now checks access and reads membership in the same database snapshot. The local development origin was changed to support signing in directly through Swagger.

The generated OpenAPI document passed schema validation. All 24 checks passed under PGlite and again with PostgreSQL 17.12. See the [backend review](TEST_PLAN.md#backend-review) for the container checks and remaining limitations. The developer still needs to review the changes and rehearse the browser workflow.

## Suggested prompts for later work

These examples have not been executed. Use one feature at a time and adapt each prompt to the actual code.

1. **Schema** — “Read the architecture and seed plan. Implement the initial migration and demo seed. Explain how the database prevents assigning a task to a nonmember. Test repeat seeding and blocked membership removal.”
2. **Authorization** — “Implement session handling and scoped task queries. Use two developers on the same project. Show integration tests for direct task URLs, comments, history, search results and totals.”
3. **Status history** — “Implement the transition table in one service. Test manager reopening, invalid transitions, concurrent requests using one version and rollback if history insertion fails.”
4. **Frontend** — “Connect the task detail screen to the documented API. Handle stale versions, failed comments and unauthorized access. Check session changes and narrow screens.”
5. **Review** — “Compare the current diff with each business rule. Identify concrete failures with file references and missing tests. Separate confirmed bugs from unverified concerns.”

## React, API integration and NestJS Devtools

**Tool and request** — OpenAI Codex. Build the React interface, configure local environments, display the NestJS module graph and separate pages from reusable components. Commit and publish completed phases to the development branch.

**Design decisions** — Use React Router for protected URLs, TanStack Query for server state and a same-origin Vite proxy for the existing session cookie. Keep the inspector opt-in in development. The requested frontend reorganization moved layout, forms, data hooks and feature components out of the root of `src`.

**Issues and corrections** — TypeScript identified five unused imports after the split. Removing those imports restored the build. A browser test showed that opening a filtered task URL before login led to the dashboard. Commit `5f1ff9d` moved redirect handling into the session-aware app entry point. A second Vite development server conflicted with the running application, so the browser suite now runs the built bundle on a separate preview port.

**Verification** — The frontend production build and the five Playwright tests in `3da70af` passed in Edge. A separate local check loaded the seeded PostgreSQL dashboard, verified desktop and mobile layouts, and read the NestJS inspector graph. The hosted Devtools interface requires a separate browser connection.

## Record during implementation

For each significant AI-assisted change, copy this entry and fill it with evidence. Remove credentials, private correspondence and personal information from prompts and output.

- **Feature and commit** —
- **Tool and significant prompt** —
- **Generated change** —
- **Human review and decision** —
- **Issue observed and reproduction** —
- **Correction and reason** —
- **Verification command and actual result** —
- **Remaining limitations** —
