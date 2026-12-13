# REST API plan

[Architecture and permissions](ARCHITECTURE.md) · [Frontend](FRONTEND.md) · [Acceptance checks](TEST_PLAN.md)

All paths below are relative to `/api`. Use JSON, UUIDs and ISO 8601 timestamps with an explicit offset. The proposed Swagger UI at `/api/docs` should describe the cookie scheme, DTOs, enums, allowed query values, response examples and errors.

## Session and projects

| Method and path | Access | Input and expected result |
| --- | --- | --- |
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

A project reader is a manager or a developer who belongs to that project. Return only `id` and `name` for each member. Only Developer accounts can join a project. Use `GET /tasks?projectId=...` for a project's tasks.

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

A task reader is a manager or the current assignee. Check access even when loading comments or history directly. Reserve status writes for the dedicated endpoint. Reject attempts to set a status during creation or a general edit.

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

Reject unknown fields and malformed IDs. Trim text fields and reject whitespace-only required values. Proposed limits are 120 characters for project names, 160 for task titles, 5,000 for descriptions and 2,000 for comments. Leave passwords untouched. Require a positive integer version for task edits. Past deadlines are valid for overdue work.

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
