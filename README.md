# Team Task Management System

**Backend progress** — NestJS now serves authentication, developer selection, project membership, task management, comments, status history and dashboard statistics. See the [REST API reference](docs/API.md) for the request formats. Swagger, the React interface and Docker Compose remain planned.

## Install and test

Use Node.js 24.11+ on the 24.x line. From the repository root run these commands.

```sh
cd backend
npm ci
npm test
```

The tests compile TypeScript and use isolated PGlite databases by default. To exercise concurrent transactions on PostgreSQL, set `TEST_POSTGRES_URL` in the shell before running `npm test`. Use a dedicated test server and a role allowed to create databases. Each suite creates a uniquely named test database, runs migrations and drops only its own database on completion. The tests do not use the application's `DATABASE_URL`.

## Start the API

To initialize an empty development database on PostgreSQL 16 or later, copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` to its PostgreSQL connection URL. From `backend/` run `npm run migration:run`. The initial rollback via `npm run migration:revert` drops all seven application tables and their data. Use it only on a disposable database.

For a local demo, set `DEMO_PASSWORD` in the ignored `backend/.env` file to a unique password of 12–128 characters. Run these commands from `backend/` after migrating.

```sh
npm run seed
npm start
```

The seed creates `manager@example.test`, `ada@example.test` and `ben@example.test`, three projects and six tasks. All three demo accounts use the supplied password. Repeating the command preserves edits and passwords. Seeding is disabled in production. Starting the server alone never seeds data.

The default API base URL is `http://localhost:3000/api`. Set the request `Origin` header to the exact configured `APP_ORIGIN` on writes, including login and logout. The default is `http://localhost:5173` for a local frontend proxy. Use a cookie-aware HTTP client and retain the session cookie between requests.

| Endpoint | Behavior |
| --- | --- |
| `POST /api/auth/login` | Send JSON with `email` and `password`. Returns the user and sets an HttpOnly cookie. Limited to 10 requests per minute per IP. |
| `GET /api/auth/me` | Returns the current user or 401 for an invalid session. |
| `GET /api/developers` | Managers receive developer IDs and names. Developers receive 403. |
| `POST /api/auth/logout` | Revokes the session, clears the cookie and returns 204. |
| `/api/projects` | List and inspect visible projects. Managers can create, edit and manage developer membership. |
| `/api/tasks` | Search, filter and page through visible tasks. Managers create, edit and assign work. |
| `/api/tasks/{id}/status` | Change status with the current task version. Only managers can reopen a completed task. |
| `/api/tasks/{id}/comments` and `/api/tasks/{id}/history` | Read and post comments, and inspect the status timeline. |
| `GET /api/dashboard` | Get counts and project completion percentages for the signed-in user. |

Sessions default to 12 hours. Use `COOKIE_SECURE=false` only for local HTTP. Production requires `COOKIE_SECURE=true` and an HTTPS application origin. Keep `.env` out of version control.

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

## Stack

Use React with Vite and TypeScript in `frontend/`, NestJS with TypeORM in `backend/`, and PostgreSQL. Run the three services with Docker Compose. Keep them in one Git repository so each feature can include its API, UI and tests.

## Assessment scope

Managers create and update projects, add developers and assign tasks. Developers can view their projects and work only on tasks assigned to them. The API enforces these permissions and records each status change.

## Before submission

Replace this planning introduction with verified setup instructions. Include prerequisites, how to create the local environment file, startup and migration steps, demo account setup, app and Swagger URLs, test commands, shutdown steps and known limitations. Keep the design notes and AI log linked. Never commit real credentials.
