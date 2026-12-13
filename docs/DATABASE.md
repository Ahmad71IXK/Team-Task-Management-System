# PostgreSQL database design

[Architecture and permissions](ARCHITECTURE.md) · [REST contract](API.md) · [Verification](TEST_PLAN.md)

A project can have many developers, and a developer can belong to many projects. Each task references a membership so the database can enforce the assignment rule.

The [initial TypeORM migration](../backend/src/database/migrations/1797200000000-InitialSchema.ts) defines the tables. The [data source options](../backend/src/database/options.ts) register all seven entities and disable automatic schema changes.

## Normalization

| Normal form | How the schema applies it |
| --- | --- |
| First normal form | Each column holds one value. Each membership, comment and status event occupies its own row. |
| Second normal form | The membership table contains only its two key columns. A developer's name depends on the developer ID and lives in users. Project details depend on the project ID and live in projects. |
| Third normal form | Tasks reference a membership without copying user names, emails or project details. Comments and history reference their authors. Progress and overdue counts are calculated from tasks. |

The task row records current state. Each status event records the historical change at a specific task version. A later change never overwrites the previous event. The API must commit each status update and its event together. The foreign key enforces membership, while the service must check the user's Developer role before adding a member.

## Relationships

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : authenticates
    USERS ||--o{ PROJECT_MEMBERS : joins
    PROJECTS ||--o{ PROJECT_MEMBERS : includes
    PROJECTS ||--o{ TASKS : contains
    PROJECT_MEMBERS ||--o{ TASKS : receives
    TASKS ||--o{ TASK_COMMENTS : has
    USERS ||--o{ TASK_COMMENTS : writes
    TASKS ||--o{ TASK_STATUS_HISTORY : records
    USERS ||--o{ TASK_STATUS_HISTORY : changes
```

One developer can work on several projects. Each task belongs to exactly one project and one current assignee. Read the team through memberships and the project task list through `tasks.project_id`. A name change only needs one update to the user record.

## Tables

Use UUID primary keys named `id` except for the composite membership key. All references use UUIDs. Columns are required unless marked optional. Use `timestamptz` for instants, ISO 8601 UTC in API responses and plain text for names and descriptions.

| Table | Fields and constraints |
| --- | --- |
| `users` | `id`, `name`, unique normalized `email`, `password_hash`, `role` limited to `MANAGER` or `DEVELOPER` |
| `sessions` | `id`, unique `token_hash`, `user_id` → users, `expires_at`, `created_at` |
| `projects` | `id`, `name`, `description` default empty string, `created_at`, `updated_at` |
| `project_members` | Primary key `(project_id, developer_id)` referencing projects and users respectively |
| `tasks` | `id`, `project_id` → projects, `assignee_id`, `title`, `description`, `priority`, `deadline`, `status`, `version`, `created_at`, `updated_at`. The assignment references membership as shown below. |
| `task_comments` | `id`, `task_id` → tasks, `author_id` → users, `body`, `created_at` |
| `task_status_history` | `id`, `task_id` → tasks, `actor_id` → users, `from_status`, `to_status`, `changed_at`, `task_version`. Unique `(task_id, task_version)`. |

## Integrity checks

The migration uses the following foreign key to protect assignments when membership changes concurrently.

```sql
ALTER TABLE tasks
  ADD CONSTRAINT tasks_assignee_membership_fk
  FOREIGN KEY (project_id, assignee_id)
  REFERENCES project_members (project_id, developer_id)
  ON DELETE RESTRICT;
```

For example, Ben belongs to Beacon, but Ada does not. The pair (Beacon, Ada) cannot appear in a task even though both IDs exist. The same constraint blocks removal while any assignment remains.

- **Task values** — Constrain priority to `LOW`, `MEDIUM` or `HIGH` and status to `TODO`, `IN_PROGRESS` or `DONE`. Tasks start at `TODO` with integer version 1. Require positive versions and nonblank titles and descriptions.
- **History** — Apply the same status values to previous and new status, require them to differ and expose no edit or delete operation for events. Follow the [transition transaction](ARCHITECTURE.md#status-and-history) for every change. Reference users directly so past authors and actors survive membership removal.
- **Progress** — Calculate status counts, overdue tasks and completion percentages from the caller's visible tasks at read time. This keeps reassignment and reopening reflected in the next read.

## Migration and verification

1. Disable TypeORM schema auto-sync. Create users and projects first, then sessions and memberships, then tasks, comments and history. Apply constraints in the migration. Reverse the dependency order for rollback.
2. Index membership by `(developer_id, project_id)`, tasks by `(project_id, assignee_id)` and `(assignee_id, status)`, unfinished tasks by deadline, comments by `(task_id, created_at)` and sessions by expiry. The history uniqueness constraint supports timeline ordering.
3. Seed explicitly using stable identities and configured demo credentials. Preserve existing edits on repeated runs. Use the [test fixtures](TEST_PLAN.md) to verify assignment constraints, status history and dashboard totals against PostgreSQL.
