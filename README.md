# Team Task Management System

**Database stage** — The PostgreSQL migration, TypeORM entities and isolated database tests are implemented. The NestJS API, React frontend, demo seed and Docker setup remain planned.

## Run the database checks

Use Node.js 24.11+ on the 24.x line. From the repository root run these commands.

```sh
cd backend
npm ci
npm test
```

The tests compile TypeScript and use an isolated in-memory PostgreSQL engine through PGlite. They do not use your configured database.

To initialize an empty development database on PostgreSQL 16 or later, copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` to its PostgreSQL connection URL. From `backend/` run `npm run migration:run`. The initial rollback via `npm run migration:revert` drops all seven application tables and their data. Use it only on a disposable database.

The main demo follows one task from assignment to completion. A manager creates a project, adds a developer and assigns work. The developer signs in, starts the task, adds a comment and completes it. The manager reviews the history and reopens the task. Both dashboards reflect the change within each user's scope.

## Start here

| Document | What it covers |
| --- | --- |
| [Two-day plan](PLAN.md) | Work order, time estimates, checkpoints and proposed commits |
| [Architecture](docs/ARCHITECTURE.md) | Stack, permissions, status rules and dashboard calculations |
| [Database design](docs/DATABASE.md) | Entity diagram, PostgreSQL tables, membership and assignment constraints |
| [REST API](docs/API.md) | Routes, validation, response shapes and errors |
| [Frontend plan](docs/FRONTEND.md) | Screens, user flows, responsive behavior and UI states |
| [Test and delivery plan](docs/TEST_PLAN.md) | Seed scenarios, automated checks, manual demo and release checklist |
| [AI usage log](docs/AI_USAGE.md) | Planning prompts, decisions and how to record implementation reviews |

## Proposed stack

Use React with Vite and TypeScript in `frontend/`, NestJS with TypeORM in `backend/`, and PostgreSQL. Run the three services with Docker Compose. Keep them in one Git repository so each feature can include its API, UI and tests.

## Assessment scope

Managers create and update projects, add developers and assign tasks. Developers can view their projects and work only on tasks assigned to them. The API enforces these permissions and records each status change.

## Before submission

Replace this planning introduction with verified setup instructions. Include prerequisites, how to create the local environment file, startup and migration steps, demo account setup, app and Swagger URLs, test commands, shutdown steps and known limitations. Keep the design notes and AI log linked. Never commit real credentials.
