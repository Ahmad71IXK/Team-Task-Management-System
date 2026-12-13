# REST API reference

[Architecture and permissions](ARCHITECTURE.md) · [Frontend](FRONTEND.md) · [Acceptance checks](TEST_PLAN.md)

All paths below are relative to `/api`. Send JSON, UUIDs and ISO 8601 timestamps with an explicit offset. Keep the login cookie for subsequent requests. Send the configured `Origin` header on every write, including login and logout.

In development, use [Swagger UI](http://localhost:3000/api/docs) or import [the OpenAPI document](http://localhost:3000/api/docs/openapi.json). Open the UI through the configured application origin. Use the login operation to establish a session. The browser sends the cookie automatically. Production disables both documentation routes.

## Session and projects

| Method and path | Access | Input and expected result |
| --- | --- | --- |
| `GET /health` | Public | Readiness probe. Returns `{"status":"ok"}` with 200 after migration, or 503 if the task table cannot be queried. |
| `POST /auth/login` | Public | Email and password. Set the session cookie and return the current user, 200. |
| `GET /auth/me` | Signed in | Return `id`, `name`, `email` and `role`, 200. |
| `POST /auth/logout` | Signed in | Revoke the session and expire its cookie, 204. |
| `GET /developers` | Manager | Return developer IDs and names for selection, 200. |
| `GET /projects` | Signed in | Return visible projects with task counts and completion percentages, 200. |
| `POST /projects` | Manager | Require `name`. Accept an optional `description`. Create a project without members or tasks, 201. |
| `GET /projects/{id}` | Project reader | Return project fields, members, visible task counts and completion percentage, 200. |
| `PATCH /projects/{id}` | Manager | Change the name, description or both, 200. |
| `PUT /projects/{id}/members/{developerId}` | Manager | Add a developer using the two IDs in the path. Repeating the same request leaves one membership, 204. |
| `DELETE /projects/{id}/members/{developerId}` | Manager | Remove membership, 204. Return 409 if any tasks still reference it. |

A project reader is a manager or a developer who belongs to that project. Project details include a `members` array with each developer's `id` and `name`. Only Developer accounts can join a project. Use `GET /tasks?projectId=...` for a project's tasks.

Project summaries include `totalTasks`, `completed`, `pending`, `inProgress`, `overdue` and `completionPercentage`. An empty visible task set yields 0%. Pending means To Do. Overdue counts unfinished tasks whose deadline has passed. Developers see only their own numbers, even when another member of the same project has tasks.

## Tasks and dashboard

| Method and path | Access | Input and expected result |
| --- | --- | --- |
| `GET /tasks` | Signed in | Paginated, filtered visible tasks, 200. |
| `POST /tasks` | Manager | Require `title`, `description`, `projectId`, `assigneeId`, `priority` and `deadline`. Create in `TODO`, 201. |
| `GET /tasks/{id}` | Task reader | All task fields, project and assignee summaries, version and timestamps, 200. |
| `PATCH /tasks/{id}` | Manager | Require `version` and at least one of title, description, assignee ID, priority or deadline. Return the updated task, 200. |
| `PATCH /tasks/{id}/status` | Task reader | Require `status` and `version`. Apply the transition rules and return the updated task, 200. |
| `GET /tasks/{id}/comments` | Task reader | Return comments with author and creation time, oldest first, 200. |
| `POST /tasks/{id}/comments` | Task reader | Require `body`. Set the authenticated author and creation time, 201. |
| `GET /tasks/{id}/history` | Task reader | Return `fromStatus`, `toStatus`, `actor`, `changedAt` and `taskVersion` per change, newest version first, 200. |
| `GET /dashboard` | Signed in | Return `totalProjects`, `totalTasks`, `completed`, `pending`, `inProgress`, `overdue` and a `projects` array with visible progress, 200. |

A task reader is a manager or the current assignee. The same visibility rule applies to comments and history. The general edit endpoint rejects `status` and `projectId`. The server sets the initial status, author, timestamps and version.

### Example workflow

1. Sign in as the demo manager and find Atlas in `GET /projects`. Use `GET /projects/{id}` to choose a member. This example uses the seeded Atlas and Ada IDs.
2. Send the following body to `POST /tasks` and keep the returned `id` and `version`.

```json
{
  "projectId": "00000000-0000-4000-8000-000000000011",
  "assigneeId": "00000000-0000-4000-8000-000000000002",
  "title": "Review navigation",
  "description": "Check keyboard access to the project list.",
  "priority": "HIGH",
  "deadline": "2027-01-15T16:00:00+02:00"
}
```

3. As Ada, send `{"status":"IN_PROGRESS","version":1}` to `PATCH /tasks/{id}/status`. The response has version 2. Post `{"body":"Keyboard navigation verified."}` to `/tasks/{id}/comments`. The comment leaves the version unchanged.
4. Send `{"status":"DONE","version":2}` to the same status endpoint. Only a manager can reopen the completed task by sending `{"status":"IN_PROGRESS","version":3}`.
5. Inspect `GET /tasks/{id}/history` for three events, newest first. Each contains both states, the actor's ID and name, a timestamp and the resulting task version.

Always use the last version read from the server. If an edit conflicts with a newer version, reload the task and review the current values before retrying. An invalid transition or a stale write returns 409 and adds no history.

### Task list contract

| Parameter | Behavior |
| --- | --- |
| `q` | Case-insensitive literal substring in title or description. Trim and limit to 100 characters. |
| `projectId`, `assigneeId` | UUID filters that can only narrow the visible set |
| `status` | `TODO`, `IN_PROGRESS` or `DONE` |
| `priority` | `LOW`, `MEDIUM` or `HIGH` |
| `overdue` | When true, apply the [overdue rule](ARCHITECTURE.md). |
| `sortBy` | `createdAt` (default), `updatedAt`, `deadline`, `priority` or `title`. Order priority by Low, Medium, High. |
| `order` | `asc` or `desc` (default). Use ID as a stable secondary sort. |
| `page`, `pageSize` | Positive integers. Default to 1 and 20 respectively. Maximum page size is 100. |

Combine filters with AND. Return `items`, `page`, `pageSize` and `total`. Compute `total` after applying visibility and filters, before pagination. An empty page returns 200 and an empty array.

Example request for the earliest unfinished deadlines that are both overdue and in progress

```http
GET /api/tasks?status=IN_PROGRESS&overdue=true&sortBy=deadline&order=asc&page=1&pageSize=20
```

### Validation and errors

Request DTOs reject unknown fields and malformed IDs. Required text values cannot be blank. Limits are 120 characters for project names, 160 for task titles, 5,000 for descriptions and 2,000 for comments. Passwords are left untouched. Task edits require a positive integer version. Past deadlines are valid for overdue work.

| HTTP status | Use |
| --- | --- |
| 400 | Malformed or unexpected input, unsupported filter, invalid enum or missing field |
| 401 | Invalid login, missing, expired or revoked session |
| 403 | Forbidden role operation, developer reopen attempt or disallowed request origin |
| 404 | Missing resource or one outside the caller's visibility |
| 409 | Stale version, invalid or unchanged status, or membership still in use |
| 422 | A well-formed ID refers to an absent or ineligible developer, or an assignee outside the project |
| 429 | Login attempts exceed the configured limit |
| 500 | Unexpected failure with a generic message and request ID |
| 503 | The readiness probe cannot reach the task table |

Use one error format. The client can branch on `code` and show a field error when `fields` is present.

```json
{
  "code": "INVALID_ASSIGNEE",
  "message": "Choose a developer who belongs to this project.",
  "fields": {
    "assigneeId": "This developer is not a project member."
  }
}
```
