# Test and delivery plan

[Schedule](../PLAN.md) · [Business rules](ARCHITECTURE.md) · [API](API.md)

**Status** — All 24 checks passed with both PGlite and PostgreSQL 17.12. The five [browser scenarios](../frontend/tests/workspace.spec.ts) passed on Microsoft Edge with a production React build and an isolated NestJS API.

- [Database tests](../backend/test/schema.test.cjs) exercise migrations, rollback and constraints.
- [Authentication tests](../backend/test/auth.test.cjs) cover repeatable seeding, visibility queries, login, expiry, logout, origin checks, rate limits and the manager-only developer directory.
- [Workflow tests](../backend/test/workflow.test.cjs) exercise the project, task, comment, status, history and dashboard routes using authenticated requests. They also run every status pair for both roles, force a history insert failure and submit two competing updates using the same task version.
- [OpenAPI tests](../backend/test/openapi.test.cjs) validate the generated document, the UI and its JavaScript bundle, operation summaries, cookie security, filters, schemas and response codes.
- [Production tests](../backend/test/production.test.cjs) check that documentation is disabled, the readiness probe detects an absent schema and the login cookie is marked Secure.

Run `npm test` from `backend/`. PGlite uses one connection. To exercise competing edits over independent connections, run the same command with `TEST_POSTGRES_URL` set in the shell as described in the [README](../README.md). The workflow suite expects one success, one 409 response and exactly one additional history event.

## React browser checks

Run `npm run test:e2e` in `frontend/` after [setting up Playwright](../README.md#verify-the-frontend). The test API uses its own in-memory database and generated password.

- Follow a protected link with filters, switch accounts and verify that another developer cannot see the task.
- Create and edit a project, add a developer and verify the eligible assignees. Assign and edit a task and confirm that removing its assignee is blocked.
- Progress a task, post a comment, check activity and reopen as a manager.
- Navigate from the overdue metric to the task list and use the mobile drawer at 390 pixels.
- Load the second page of filtered results, then change a filter and verify that pagination resets.

## Backend review

The review covered request validation, role and resource checks, assignment integrity, transaction boundaries, API documentation and container startup.

| Finding | Change and verification |
| --- | --- |
| A malformed JSON body could appear in a parser error message. | The exception filter now returns a generic 400. A regression test submits malformed login JSON and checks the exact response. |
| A membership change between the project access check and the roster query could return inconsistent data. | Both queries now run in one repeatable-read transaction. The workflow tests cover project visibility, removal and access after reassignment. |
| The original frontend proxy origin prevented direct writes from Swagger at port 3000. | The local template uses the API origin. Keep the exact origin check enabled and adjust the setting when introducing a frontend proxy. |
| Invalid environment values could silently select the wrong startup behavior. | Startup checks the environment name, connection URL, origin and production cookie settings. Database credentials stay outside the Docker build context. |

The backend image was built under a temporary Docker engine in WSL. The smoke test ran development and production containers against PostgreSQL in an isolated network namespace. It verified migration, repeat seeding, non-root execution, Docker health, documentation exposure, login, dashboard data, logout and rejection of a revoked cookie. The development and production containers were stopped after the checks. No Docker service was installed permanently.

The browser tests exercise the Vite proxy and real requests with a session cookie. The full Compose network, host-to-container access and TLS termination still need integration testing. For a multi-instance deployment, review shared login rate limits and expired session cleanup.

## Repeatable demo and test data

Create one manager and two developers, Ada and Ben. Supply the demo password through local configuration. Use a fixed clock for automated tests and deadlines relative to the initial seed time for the demo. Assign stable IDs and include real transition records for seeded tasks already in progress or done.

| Project | Members | Task | Assignee | Priority | Status | Deadline relative to seed |
| --- | --- | --- | --- | --- | --- | --- |
| Atlas | Ada, Ben | T1 Draft release notes | Ada | High | To Do | −1 day |
| Atlas | Ada, Ben | T2 Review access form | Ada | Medium | In Progress | +2 days |
| Atlas | Ada, Ben | T3 Publish guide | Ada | Low | Done | −2 days |
| Atlas | Ada, Ben | T4 Test access form | Ben | High | To Do | +1 day |
| Beacon | Ben | T5 Review invoices | Ben | Medium | In Progress | −3 days |
| Beacon | Ben | T6 Export invoices | Ben | Low | Done | +4 days |
| Cedar | Ada | No tasks | — | — | — | — |

### Expected results before mutations

| Viewer | Projects | Tasks | Pending | In progress | Completed | Overdue | Atlas | Beacon | Cedar |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Manager | 3 | 6 | 2 | 2 | 2 | 2 | 25% | 50% | 0% |
| Ada | 2 | 3 | 1 | 1 | 1 | 1 | 33% | Hidden | 0% |
| Ben | 2 | 3 | 1 | 1 | 1 | 1 | 0% | 50% | Hidden |

Ada and Ben share Atlas. This makes T4 a useful check for accidental access through project membership. T3 tests that a completed task past its deadline is excluded from overdue counts.

## Automated checks

The Node test runner and Supertest exercise the actual migrations, guards, validation and exception filter. Each suite uses a fresh database. The workflow suite starts from the seeded counts, then exercises independent mutations with separate cookie sessions for each actor. The matrix below describes acceptance scenarios. Some tests use equivalent projects and tasks to avoid changing later fixtures.

| ID | Exercise | Expected result |
| --- | --- | --- |
| A1 | Login with correct and incorrect credentials. Read `/auth/me`, log out and replay the old cookie. | Valid login returns the correct identity. Wrong credentials, expired sessions and revoked cookies return 401. No password hash is exposed. |
| A2 | Call protected routes anonymously, then try manager operations as Ada. | Anonymous requests return 401. Project edits, membership changes, task creation, assignment and metadata edits as Ada return 403. |
| A3 | Open Beacon as Ada. Request T4 details, comments and history, then attempt to comment and change its status. | Each request returns 404. No task, comment or history data changes. |
| A4 | Search for “access form” as Ada, request Ben's assignee filter and inspect pagination totals. | The search finds T2 only. Filtering by Ben yields zero results. No hidden task contributes to totals. |
| A5 | Send a write from an unapproved origin. Inspect session cookie attributes and test the login attempt limit. | Origin rejected with 403. Cookie matches environment settings. Excess attempts receive 429. |
| P1 | Add Ben to Cedar twice. Try to add the manager as a developer. | Ben appears once in the member list. Adding the manager returns 422. |
| P2 | Create a Beacon task for Ada, assign a task to the manager, then try to reassign T5 to Ada. | Each fails with 422. T5 stays assigned to Ben. |
| P3 | Remove Ada from Atlas, then reassign all her Atlas tasks to Ben and retry removal. | Initial removal returns 409. Subsequent removal succeeds. Ada loses Atlas access. |
| P4 | In isolated database tests, insert a Beacon task for Ada directly, then separately attempt to delete Ben's Beacon membership. | PostgreSQL rejects both writes through the composite foreign key, independently of API checks. |
| S1 | Create an assigned task. Attempt to supply a status on create or general edit. | New tasks start in To Do with version 1 and no transition events. Unexpected status fields return 400. |
| S2 | Exercise every current/requested status pair for each role, including unchanged states. | Match the [transition table](ARCHITECTURE.md). Direct To Do → Done fails for both roles. Rejections produce no history. |
| S3 | Ada starts and completes T1, tries to reopen it, then the manager reopens it. | Ada's reopen returns 403. Exactly three events preserve old and new status, actor, timestamp and version in order. |
| S4 | Submit two simultaneous valid changes with the same task version. Simulate history insert failure in a separate test. | One change succeeds and the stale one returns 409. A failed history insert rolls back both status and version. |
| S5 | Ada comments and the manager reassigns the task. Ada tries another comment. | First comment retains its author and time. Later access is denied. Comments and assignment changes create no status events. |
| L1 | Combine project, priority and status filters. Sort by deadline and priority. Page through equal sort values. | Correct filtered totals, priority order, stable pages and no duplicates. Out-of-range pages are empty. |
| D1 | Compare every role against the table above. Check deadlines before, exactly at and after the test clock. | Counts and percentages match. Exactly due is not overdue. Reopening a late task makes it overdue again. |
| V1 | Send whitespace titles, invalid IDs, invalid priority, bad timestamps, injected actor fields, unknown sort columns and excessive page sizes. | 400 with a useful error. No partial writes, stack traces, SQL or secrets. |

## Browser rehearsal

Use a fresh seed. Run the main flow at desktop width and repeat the essential actions at a narrow mobile width.

1. Sign in as the manager. Check the initial dashboard, create a project, edit its name, add Ada as a developer and assign her a new task. Confirm Ben is absent from the assignee list.
2. Sign in as Ada. Find the task using search and filters. Confirm no manager controls appear. Start it, add a comment and complete it. Verify two status entries and 100% project progress.
3. Sign in as Ben. Confirm the new project and task are absent. Open the copied task link directly and confirm the unavailable state.
4. Return as the manager. Verify the comment and both history entries. Reopen the task and confirm a third entry, 0% completion and the updated dashboard.
5. Check keyboard navigation, empty results, slow loading, a failed save, session expiry and logout followed by the browser Back button.

## Delivery checklist

- [ ] From a clean checkout, create the local environment file using `.env.example` and supply local values. Confirm no credentials are committed.
- [ ] Run the planned `docker compose up --build` workflow in a fresh Compose project. Confirm all three services start, migrations succeed and optional demo seeding works.
- [ ] Check login, Swagger, a browser deep link and persistence after restart. Running the seed twice must leave counts unchanged.
- [ ] Run linting, type checks, production builds, automated tests and the browser rehearsal. Record the actual commands, results and remaining issues.
- [ ] Review the Git history and diff for accidental files, authorization gaps, unhandled errors and missing tests.
- [ ] Update the [README](../README.md) with verified commands, environment variables, demo access, URLs, migrations, test isolation and safe shutdown instructions.
- [ ] Complete the [AI log](AI_USAGE.md). Be ready to explain the membership constraint, transaction, role scopes and one issue found during verification.
