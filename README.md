# Team Task Management System

Relay is a team task manager built with React, TypeScript, NestJS and PostgreSQL. Managers organize projects and assign work. Developers update their tasks, add comments and track changes. The [React workspace](#run-the-react-workspace), NestJS REST API and PostgreSQL database run together with [Docker Compose](compose.yaml).

## Start with Docker Compose

Install Docker Engine with the Compose v2 plugin or Docker Desktop. Run the commands below from the repository root in the terminal that has Docker access. With Docker installed inside WSL, use that Ubuntu terminal.

1. Create the root `.env`. If Node.js is installed, run `node scripts/init-env.mjs`. This generates two random passwords and preserves an existing file. Otherwise copy [.env.example](.env.example) to `.env` and set `POSTGRES_PASSWORD` to a long random hexadecimal string and `DEMO_PASSWORD` to a unique 12–128 character password.
2. Start the services and wait for readiness.

```sh
docker compose up --build -d --wait
docker compose ps -a
```

3. Open [Relay](http://localhost:8080). Use the root `.env` value of `DEMO_PASSWORD` for the demo accounts. The separate `frontend/.env` and `backend/.env` files are only needed for the development workflow below.

| Email | Role | Initial view |
| --- | --- | --- |
| `manager@example.test` | Manager | All three projects and six tasks |
| `ada@example.test` | Developer | Atlas and Cedar, with three personal tasks |
| `ben@example.test` | Developer | Atlas and Beacon, with three personal tasks |

Use [Swagger](http://localhost:8080/api/docs), the [OpenAPI document](http://localhost:8080/api/docs/openapi.json) or [API readiness](http://localhost:8080/api/health) through the same origin. Use `localhost` for browser requests because the API checks the exact origin on writes. To change the port, set `WEB_PORT` in the root file and repeat the startup command.

### How startup works

- PostgreSQL 17 stores its data in the Compose volume `postgres-data`. PostgreSQL and the API stay on the private Compose network.
- The one-off `migrate` service uses the built API image to run TypeORM migrations after PostgreSQL is ready. An exit code of 0 is expected. A nonempty `DEMO_PASSWORD` also enables the repeatable demo seed. An empty value skips it. A new, unseeded database has no users.
- NestJS starts after the job succeeds. Nginx serves the compiled React application, supports direct links and forwards `/api` to the healthy API. The web port is published on loopback only.
- Changing a password in the environment file does not reset an existing PostgreSQL role or a seeded user. Keep the original values for an existing volume. The database password goes into the connection URL, so use only hexadecimal characters.
- This is a local HTTP setup. NestJS runs in development mode for Swagger. For a public deployment use HTTPS, set the matching origin, enable secure cookies and production mode, and keep demo seeding and the inspector disabled.

To inspect the NestJS modules locally, start with the optional override and connect [NestJS Devtools](https://devtools.nestjs.com) to port `8000`.

```sh
docker compose -f compose.yaml -f compose.devtools.yaml up --build -d --wait
```

On Windows with Docker Engine installed inside Ubuntu, run Compose in the Ubuntu terminal and keep that WSL session open. If the WSL distribution stops when the last command finishes, run `docker compose wait web` after startup and leave it running until shutdown. Alternatively, from the repository root in PowerShell, these commands start the local inspector configuration and keep the WSL session attached to the web container.

```powershell
wsl.exe -d Ubuntu-24.04 -u root -- docker compose -f compose.yaml -f compose.devtools.yaml up -d --wait
wsl.exe -d Ubuntu-24.04 -u root -- docker compose wait web
```

Use the distribution name shown by `wsl.exe --list`. This example assumes Docker was installed inside Ubuntu and requires elevated access there. Docker Desktop users can run the standard Compose commands directly.

### Logs, restart and shutdown

```sh
docker compose logs --tail=40 migrate web
docker compose restart
docker compose down
```

Use `docker compose up -d --wait` to start again. The named database volume survives normal shutdown. Avoid the volume removal flag unless you intend to erase the data. Rebuild after changing source code. If startup fails, check the migration output and available ports first. Keep logs, the root `.env` and the inspector token private.

## Develop without Docker

### Install and test

Use Node.js 24.11+ on the 24.x line. From the repository root run these commands.

```sh
cd backend
npm ci
npm test
```

The tests compile TypeScript and use isolated PGlite databases by default. To exercise concurrent transactions on PostgreSQL, set `TEST_POSTGRES_URL` in the shell before running `npm test`. Use a dedicated test server and a role allowed to create databases. Each suite creates a uniquely named test database, runs migrations and drops only its own database on completion. The tests do not use the application's `DATABASE_URL`.

### Start the API

To initialize an empty development database on PostgreSQL 16 or later, copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` to its PostgreSQL connection URL. For React, set `APP_ORIGIN=http://localhost:5173` in that file. From `backend/` run `npm run migration:run`. The initial rollback via `npm run migration:revert` drops all seven application tables and their data. Use it only on a disposable database.

For a local demo, set `DEMO_PASSWORD` in the ignored `backend/.env` file to a unique password of 12–128 characters. Run these commands from `backend/` after migrating.

```sh
npm run seed
npm start
```

The seed creates `manager@example.test`, `ada@example.test` and `ben@example.test`, three projects and six tasks. All three demo accounts use the supplied password. Repeating the command preserves edits and passwords. Seeding is disabled in production. Starting the server alone never seeds data.

## Run the React workspace

Set `APP_ORIGIN=http://localhost:5173` in `backend/.env` **before starting NestJS**. If the API is already running, restart it after editing the file. Copy `frontend/.env.example` to `frontend/.env` for the local Vite proxy. Keep local credentials in the ignored backend file and out of the frontend bundle.

From the repository root, start the frontend in a separate terminal.

```sh
cd frontend
npm ci
npm run dev
```

Open [Relay](http://localhost:5173) and use a demo email with the `DEMO_PASSWORD` you supplied during seeding. Sign in as the manager to create projects, manage members and assign tasks. Sign out and use a developer account to see only assigned work. Press Ctrl+K or Cmd+K to focus task search.

Vite forwards `/api` to `API_TARGET` (default `http://127.0.0.1:3000`). Use [Swagger via the proxy](http://localhost:5173/api/docs) for interactive requests with this origin. The browser keeps the session in an HttpOnly cookie.

### Inspect NestJS modules

For local development only, set `NODE_ENV=development` and `NEST_DEVTOOLS=true` in `backend/.env`, then restart the API. Connect [NestJS Devtools](https://devtools.nestjs.com) to the local inspector on port `8000` and open the graph. The inspector supplies graph data to the Devtools application. Keep the inspector on a trusted development machine and leave it disabled in shared environments. See the [NestJS Devtools guide](https://docs.nestjs.com/devtools/overview).

### Verify the frontend

After installing dependencies in both folders, run these commands from `frontend/`.

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

With Edge installed, PowerShell users can skip the browser download and run `$env:PLAYWRIGHT_CHANNEL='msedge'` before `npm run test:e2e`. The browser suite builds both apps, serves the production bundle at `127.0.0.1:5174`, and starts a separate API on port `3100` with a disposable PGlite database. The suite generates a temporary password. Your running API, PostgreSQL data and demo credentials stay separate.

## Try the API with Swagger

1. Open [Swagger through React](http://localhost:5173/api/docs) or, for API-only development with the original template, [Swagger directly](http://localhost:3000/api/docs). The [OpenAPI JSON](http://localhost:3000/api/docs/openapi.json) is also available. Both routes are disabled in production.
2. Expand **POST /api/auth/login**, choose **Try it out**, and enter the manager email and your local demo password. Execute the request. The browser stores the HttpOnly cookie.
3. Execute **GET /api/auth/me** and **GET /api/dashboard**. A fresh manager session should show three projects and six tasks. Follow the [task walkthrough](docs/API.md#example-workflow) to record status changes.
4. Log out, sign in as Ada and check the dashboard again. Ada sees two projects and three tasks in the original seed.

The default API base URL is `http://localhost:3000/api`. Writes require an `Origin` header matching `APP_ORIGIN`. Browsers set this automatically. For direct Swagger use, set `APP_ORIGIN=http://localhost:3000` as in the current template. If you use a development proxy at `http://localhost:5173`, configure that origin and open Swagger through the same proxy. Restart the API after changing the environment.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/health` | Public readiness check. Returns 200 if the task table can be queried and 503 otherwise. |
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

## Run the backend in Docker

From the repository root, copy `backend/.env.example` to `backend/.env.docker` for local development. Use a PostgreSQL URL reachable from inside the container. The commands below map `host.docker.internal` to the Docker host for an existing local PostgreSQL server. Ensure PostgreSQL accepts connections from the container. Keep the development origin and port from the template.

```sh
docker build -t team-tasks-api ./backend
docker run --rm --add-host=host.docker.internal:host-gateway --env-file backend/.env.docker team-tasks-api node node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
```

To create local demo data, set `DEMO_PASSWORD` in the local file for this one-off command. Remove it from the file before starting the API.

```sh
docker run --rm --add-host=host.docker.internal:host-gateway --env-file backend/.env.docker team-tasks-api node dist/database/seeds/run.js
```

Start the API and check [readiness](http://localhost:3000/api/health). Stop it with `docker stop team-tasks-api` from another terminal.

```sh
docker run --rm --name team-tasks-api --add-host=host.docker.internal:host-gateway --env-file backend/.env.docker -p 127.0.0.1:3000:3000 team-tasks-api
```

The image runs compiled JavaScript as the `node` user. It defaults to production. The local template explicitly selects development for Swagger and HTTP cookies. For production, use a separate configuration with `NODE_ENV=production`, a trusted HTTPS origin and secure cookies. Run migrations before starting the API. The container does not automatically migrate or seed.

## Start here

| Document | What it covers |
| --- | --- |
| [Two-day plan](PLAN.md) | Work order, time estimates, checkpoints and proposed commits |
| [Architecture](docs/ARCHITECTURE.md) | Stack, permissions, status rules and dashboard calculations |
| [Database design](docs/DATABASE.md) | Entity diagram, PostgreSQL tables, membership and assignment constraints |
| [REST API](docs/API.md) | Routes, validation, response shapes and errors |
| [React workspace](docs/FRONTEND.md) | Screens, user flows, responsive behavior and UI states |
| [Test and delivery plan](docs/TEST_PLAN.md) | Seed scenarios, automated checks, manual demo and release checklist |
| [AI usage log](docs/AI_USAGE.md) | Planning prompts, decisions and how to record implementation reviews |

## Stack

Use React with Vite and TypeScript in `frontend/`, NestJS with TypeORM in `backend/`, and PostgreSQL. Run the three services with Docker Compose. Keep them in one Git repository so each feature can include its API, UI and tests.

## Assessment scope

Managers create and update projects, add developers and assign tasks. Developers can view their projects and work only on tasks assigned to them. The API enforces these permissions and records each status change.

## Verification

See the [test results and delivery checklist](docs/TEST_PLAN.md) for the backend, React and Compose checks.
