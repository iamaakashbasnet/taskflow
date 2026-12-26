# TaskFlow

TaskFlow is a project and task management system. The monorepo contains a Node.js/TypeScript API (`/backend`) and a Next.js UI (`/frontend`).

The API uses PostgreSQL with Sequelize, JWT authentication, and RabbitMQ for assignment and due-date notifications. The HTTP process writes work to the database and returns immediately; a separate worker publishes and consumes messages.

## Setup

Requirements:

- Node.js 22+
- Docker and Docker Compose

Create a local environment file:

```bash
cp .env.example .env
```

`npm start` also copies `.env.example` to `.env` when `.env` is missing.

For local development outside Docker, install workspace dependencies:

```bash
npm install
```

Docker builds install their own dependencies, so a host `npm install` is only needed for local `npm run dev:*` commands.

Development values live in `.env`. Production values belong in `.env.production` (see `.env.production.example`). The API loads `.env.<NODE_ENV>` first, then `.env`, from the process working directory or the repo root. Process environment variables always win. Secrets stay in env files and are never committed.

Docker Compose interpolates variables from `.env`. For a Compose-based production run, put the production values in `.env` or start Compose with `--env-file`.

## Running

### Docker (recommended)

```bash
npm start
```

This builds and starts PostgreSQL, RabbitMQ, Mailpit, the API, the background worker, and the frontend. The API container applies migrations and seeds the admin account before listening.

| Service | URL |
| --- | --- |
| App | http://localhost:3000 |
| API | http://localhost:4000/api/v1 |
| Swagger | http://localhost:4000/docs |
| OpenAPI | http://localhost:4000/openapi.yaml |
| Health | http://localhost:4000/health |
| Mail catcher | http://localhost:8025 |
| RabbitMQ UI | http://localhost:15672 (`guest` / `guest`) |

Seeded admin: `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`. With the example file that is `admin@taskflow.local` / `Admin123!ChangeMe`.

`npm start` runs Compose in the foreground. Press Ctrl+C to stop the services and keep the database volume. From another terminal, `npm run stop` runs `docker compose down`. Logs: `npm run logs`.

Equivalent Compose commands:

```bash
docker compose up --build
docker compose down
```

### Local development

Start infrastructure only:

```bash
docker compose up -d postgres rabbitmq mailpit
npm install
npm run db:migrate
npm run db:seed
```

Then run the API, worker, and UI in separate terminals:

```bash
npm run dev:backend
npm run dev:worker
npm run dev:frontend
```

| Service | URL |
| --- | --- |
| App | http://localhost:5173 |
| API | http://localhost:4000/api/v1 |
| Swagger | http://localhost:4000/docs |

The local Next.js server listens on port 5173. The browser calls `NEXT_PUBLIC_API_URL`, which defaults to `http://localhost:4000` when that variable is unset. `CORS_ORIGINS` in `.env.example` already allows both `http://localhost:3000` and `http://localhost:5173`.

Useful checks:

```bash
npm run typecheck
npm run build
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development`, `test`, or `production` |
| `PORT` | API listen port (default `4000`) |
| `LOG_LEVEL` | Pino log level |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` / `POSTGRES_PORT` | Compose PostgreSQL settings |
| `DATABASE_URL` | PostgreSQL connection string used by the API and worker |
| `DB_SSL` / `DB_LOGGING` / `DB_POOL_MAX` | Sequelize connection options |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Access token signing. `JWT_SECRET` must be at least 32 characters |
| `BCRYPT_ROUNDS` | Password hashing cost |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seeded admin account |
| `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API |
| `RABBITMQ_URL` | Broker URL used by the worker |
| `RABBITMQ_PORT` / `RABBITMQ_MANAGEMENT_PORT` | Published RabbitMQ ports |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_FROM` | Outbound email (Mailpit locally) |
| `MAILPIT_SMTP_PORT` / `MAILPIT_UI_PORT` | Published Mailpit ports |
| `OUTBOX_POLL_INTERVAL_MS` | How often the worker publishes unpublished outbox rows |
| `DUE_REMINDER_INTERVAL_MS` | How often the worker looks for due tasks |
| `FRONTEND_PORT` | Published Docker frontend port (default `3000`) |
| `NEXT_PUBLIC_API_URL` | Browser-facing API base URL compiled into the frontend |

See `.env.example` and `.env.production.example` for complete templates.

## Decisions

- A global Admin can manage every project and task. Members only access projects they belong to.
- Only the project creator or an Admin can edit or delete a project, or manage members.
- Any project member can create and edit tasks. Only the task creator, project creator, or an Admin can delete a task.
- Removing a member unassigns their tasks and writes an activity row for each change.
- Projects and tasks are soft-deleted so history survives.
- Public registration always creates a Member. The Admin account is seeded.
- Creating a project also adds the creator as a member.

## Database design

| Table | Role |
| --- | --- |
| `users` | Accounts, roles, and password hashes |
| `projects` | Project records with `created_by_id` and `deleted_at` |
| `project_members` | Many-to-many membership, unique `(project_id, user_id)` |
| `tasks` | Tasks belonging to a project, with optional assignee and due date |
| `task_activities` | Append-only history of task changes |
| `notifications` | In-app notifications, unique per `event_id` |
| `processed_events` | Idempotency keys for consumed messages |
| `outbox_events` | Events written in the same transaction as the business change |
| `task_due_reminders` | One reminder per task per due date |
| `schema_migrations` | Applied Umzug migrations |

Relationships:

- One user can create many projects (`projects.created_by_id` → `users.id`).
- A project has many members, and a user can belong to many projects (`project_members`).
- A project has many tasks (`tasks.project_id` → `projects.id`).
- A task can be assigned to one user (`tasks.assignee_id` → `users.id`).
- A task has many activity records (`task_activities.task_id` → `tasks.id`).
- A user can perform many task activities (`task_activities.actor_id` → `users.id`).
- A user can receive many notifications (`notifications.user_id` → `users.id`).

Foreign keys keep members, tasks, activity, and notifications attached to real users and projects. Check constraints enforce roles, task status (`TODO`, `IN_PROGRESS`, `COMPLETED`), and priority (`LOW`, `MEDIUM`, `HIGH`). Soft-deleted rows stay in place; queries filter `deleted_at IS NULL`.

Migrations live in `backend/src/database/migrations`. The seeder in `backend/src/database/seeders/adminSeeder.ts` creates the admin account if it does not already exist.

## Architecture

Backend modules follow a domain-oriented layout: `auth`, `user`, `project`, `task`, `activity`, and `notification`. Each module keeps business rules away from Express and Sequelize.

```text
backend/src/
  main.ts                 API process entry
  worker.ts               Outbox relay, notification consumer, due-date job
  app.ts                  Express wiring, Swagger, routes
  config/env.ts           Environment loading and validation
  database/               Sequelize models, migrations, admin seeder
  shared/                 Errors, logging, HTTP helpers, DB pool
  modules/
    auth/                 Register, login, JWT middleware
    user/                 Profile read/update
    project/              Project CRUD and membership
    task/                 Task CRUD, filters, dashboard
    activity/             Task activity types and persistence model
    notification/         In-app notifications and RabbitMQ adapters
```

Each feature module uses the same layers where they apply:

```text
modules/<name>/
  domain/           Entities, access rules, repository interfaces
  application/      Use cases, DTOs, controller factories
  infrastructure/   Sequelize repositories, models, messaging
  http/             Routes, controllers, Zod schemas
```

Domain and application code do not import Express or Sequelize. Controllers call use cases. Use cases depend on repository interfaces. Factories in `application/factories` construct the concrete Sequelize implementations.

The API process serves HTTP only. It writes outbox rows and never waits for email or RabbitMQ. The worker process publishes the outbox, consumes notification events, and runs the due-date job. If RabbitMQ or the worker is down, the API stays up and events remain in the outbox.

The frontend is a Next.js App Router app. Public routes are login and register. Authenticated routes cover the dashboard, projects, tasks, and profile. Shared UI lives in `frontend/src/components`, API calls in `frontend/src/lib`, and session state in `frontend/src/stores`.

All JSON API responses use one envelope:

```json
{ "success": true, "data": {} }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

Interactive API docs are at `/docs`.

## Important queries and indexes

**Project list.** `GET /projects` paginates with `limit`/`offset`, filters by name with `ILIKE`, and sorts by `name`, `createdAt`, or `updatedAt` in SQL. Members join `projects` to `project_members` on `project_id` and filter `user_id`. Admins scan active projects. Partial indexes `projects_active_updated_at_idx` and `projects_active_name_idx` support the default sort and name search. `project_members_user_id_idx` supports “projects I belong to”. `projects_created_by_id_idx` supports ownership lookups.

**Task list.** `GET /projects/:projectId/tasks` filters in SQL by `status`, `priority`, and `assignee_id`, then applies `LIMIT`/`OFFSET`. Indexes: `tasks_project_active_idx`, `tasks_project_status_idx`, `tasks_project_priority_idx`, `tasks_assignee_active_idx`. Assignee names are loaded with a single `include`, not per row.

**Task details.** `GET /tasks/:taskId` loads the task, assignee, project, and activity history in one query:

- `tasks` → `users` (`assignee_id`) for the assignee
- `tasks` → `projects` (`project_id`) for the project, requiring `deleted_at IS NULL`
- `tasks` → `task_activities` (`task_id`) → `users` (`actor_id`) for history

`task_activities_task_created_idx` keeps the history ordered by `created_at`. Selected attributes avoid password hashes and unused columns.

**Due reminders.** The worker selects incomplete assigned tasks whose `due_date` is today or earlier and that have no `task_due_reminders` row for that date. `tasks_due_incomplete_idx` supports that scan. Inserting `(task_id, due_date)` is the uniqueness guard, so each due date emits one reminder.

**Outbox relay.** Unpublished rows are read with `outbox_events_unpublished_idx` (`published_at IS NULL`).

**Notifications.** `notifications_user_created_idx` supports listing a user’s recent in-app notifications.

Multi-write operations use transactions: project create with creator membership, task create/update/delete with activity and outbox rows, member removal with task unassignment, and due-reminder insert with the matching outbox event.

## Message flow and failure handling

1. Assigning a task, or the due-date job, writes an `outbox_events` row in the same transaction as the change.
2. The worker relay publishes unpublished events to the durable `taskflow.events` exchange with publisher confirms, then marks them published. Messages are persistent.
3. The notification consumer uses durable queue `taskflow.notifications`, prefetch 1, and routing keys `task.assigned` and `task.due`.
4. After a successful in-app notification and email, the consumer records `processed_events` and ACKs the message.
5. `processed_events` and unique `notifications.event_id` skip duplicate in-app notifications if a message is redelivered.
6. Failures retry up to 3 times through `taskflow.notifications.retry` (5s delay). After the last failure the message is copied to `taskflow.notifications.dlq`. The original delivery is ACKed after the retry or DLQ publish so the queue does not stall.
7. HTTP responses return as soon as the database transaction commits. Email and broker work happen later in the worker.

If publishing fails, the outbox row stays unpublished and the next relay cycle tries again. Consumer failures stay in the worker; they do not take down the API.

## Extra libraries

- `express` — HTTP API
- `sequelize` / `pg` — PostgreSQL access
- `umzug` — migrations
- `zod` — request and environment validation
- `jsonwebtoken` / `bcryptjs` — auth
- `amqplib` — RabbitMQ
- `nodemailer` — SMTP email
- `pino` / `pino-http` — logging
- `dotenv` — environment files
- `swagger-ui-express` / `yaml` — API docs
- Next.js, React, Zustand, Tailwind, dnd-kit — frontend
