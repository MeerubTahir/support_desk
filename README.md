# Support Desk

A small internal support-ticket system: a Rails JSON API backend + a React
admin frontend, containerized with Docker.

## Stack

- **Backend**: Rails 8.1 (API-only), PostgreSQL, Sidekiq/Redis, CanCanCan, Ransack, Pagy, RSpec
- **Frontend**: Vite + React + TypeScript, Ant Design, TanStack Query, React Router
- **Infra**: Docker Compose (Postgres, Redis, Rails API, Sidekiq worker)

## Setup

### 1. Backend + supporting services (Docker)

```bash
cp .env.example .env
docker compose up
```

This brings up Postgres, Redis, the Rails API (`web`, on `http://localhost:3000`),
and the Sidekiq worker. A one-off `migrate` service runs migrations and seeds
automatically on every `up` (idempotent — safe to re-run).

**Seed credentials** (also printed by the seed task):

| Role  | Email                        | Password      |
|-------|-------------------------------|---------------|
| admin | admin@supportdesk.test         | password123 |
| agent | agent1@supportdesk.test        | password123 |
| agent | agent2@supportdesk.test        | password123 |

Sidekiq's web UI is mounted at `http://localhost:3000/sidekiq` (open by
default locally; set `SIDEKIQ_USER`/`SIDEKIQ_PASSWORD` in `.env` to protect it).

### 2. Frontend (run separately, not containerized)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend is deliberately **not** included
in `docker-compose.yml` — Vite's dev-server HMR over a Docker volume mount is
flaky on Windows, and the assignment explicitly allows serving it separately
as long as that's documented (§2.4). `DEPLOYMENT.md` covers how it's built
and served in production.

### Running tests

```bash
cd backend
bundle exec rspec
```

Needs a reachable Postgres + Redis — either point `backend/.env` at the
Dockerized ones (```docker compose up postgres redis -d``` then map their
ports out, or run RSpec inside the `web` container) or run local instances on
the ports in `backend/.env`.

## Architecture overview

- **Service objects** (`app/services/tickets/`) hold all ticket business
  logic — `CreateTicket`, `AssignTicket`, `ChangeStatus` — keeping controllers
  thin and models free of fat callbacks.
- **Authorization** via CanCanCan (`app/models/ability.rb`): admins manage
  everything; agents can only read/update tickets assigned to them and
  comment on those tickets.
- **Auth** is an opaque bearer token (`ApiToken`), not JWT — simpler to
  reason about, instantly revocable, and closer to a familiar
  session-token-in-a-table pattern than to a signed-claim scheme.
- **Decoupled side effects**: `Tickets::ChangeStatus` fires
  `ActiveSupport::Notifications.instrument("ticket.status_changed", ...)`
  instead of writing directly to the audit log; `TicketAuditLogSubscriber`
  (wired in `config/initializers/subscribers.rb`) is the only thing that
  writes `TicketAuditLog` rows. Similarly, ticket creation/assignment enqueue
  `TicketNotificationJob` (a real Sidekiq/Redis job, never `perform_now`)
  rather than sending mail inline.
- **Filtering/sorting/pagination** on `GET /api/v1/tickets` uses Ransack (with
  an explicit `ransackable_attributes` allowlist) and Pagy.
- **Frontend** uses TanStack Query for all server state — optimistic updates
  for status changes and reassignment (fast, low-risk, easy to roll back on
  error), pessimistic (wait-for-server) for adding comments (content has to
  round-trip correctly). Antd is used idiomatically throughout: color-coded
  status/priority tags, loading/error/empty states everywhere data is
  fetched, toasts on every mutation.

## What I'd do with more time

- A small aggregate endpoint for per-status ticket counts, to bring back the
  "stat row" dashboard feel from the original design without four extra list
  requests just to compute counts client-side.
- `docker-compose.dev.yml` split (bind-mounted, build-from-source) vs. the
  current prebuilt-image `docker-compose.yml`, per the assignment's bonus
  suggestion.
- Broader RSpec coverage — more edge cases on Ransack filter combinations,
  Pagy boundary conditions, and a request spec directly exercising the
  Sidekiq queue adapter end-to-end rather than the ActiveJob test adapter.
- A live deployment (see `DEPLOYMENT.md` for the plan) — not attempted here
  given the one-day window.
- Confirm-before-destructive-transition (e.g. a `Popconfirm` before closing
  or resolving a ticket) — currently every status change is optimistic with
  no confirmation step, which is fast but a little too easy to fat-finger.
