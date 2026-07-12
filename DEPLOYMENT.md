# Deployment Plan

Deploying to **Railway**. This repo is Railway-ready: `backend/Dockerfile`,
`frontend/Dockerfile`, and a `railway.json` per service are already in place.

## Target platform: Railway

**Choice: Railway**, over Fly.io/Render/a plain VPS.

- Deploys straight from a Dockerfile with no adaptation — both
  `backend/Dockerfile` and `frontend/Dockerfile` build and run as-is.
- **One repo, multiple services**: this is a monorepo (`backend/`,
  `frontend/`), and Railway supports pointing several services at different
  root directories of the same repo — no need to split into separate repos
  or fight a buildpack that expects one app per repo.
- Managed **Postgres** and **Redis** are one click each from Railway's
  plugin marketplace, land in the same private network as the app services,
  and inject `DATABASE_URL`/`REDIS_URL` automatically — no connection
  strings to hand-assemble.
- `web` and `worker` are just two services built from the same
  `backend/Dockerfile` with different start commands (see below) — same
  shape as the `web`/`worker` split already in `docker-compose.yml`, so
  nothing about the app's architecture changes to deploy it.

## Services to create in Railway

From one Railway project, four services + two plugins:

| Service | Root directory | Config file | Notes |
|---|---|---|---|
| `web` | `backend/` | `railway.json` (default) | Public domain, serves the API |
| `worker` | `backend/` | `railway.worker.json` (set as this service's Config File Path) | No public domain needed |
| `frontend` | `frontend/` | `railway.json` (default) | Public domain, serves the React app |
| Postgres | — | Railway plugin | Provides `DATABASE_URL` |
| Redis | — | Railway plugin | Provides `REDIS_URL` |

`web` and `worker` both point at `backend/` but need different start
commands — Railway lets each service load a *different* config file from
the same directory via its **Settings → Config File Path** field, which is
why `backend/railway.worker.json` exists as a second file (it sets
`deploy.startCommand: "bundle exec sidekiq"`; `web` uses the plain
`railway.json`, which has no `startCommand` override and just runs the
Dockerfile's default `CMD`).

## Secrets and environment variables

- **Never committed.** `.env`/`.env.example`... pattern as in the repo root
  — real values only ever live in Railway's dashboard (or `railway variables
  set` via CLI), encrypted at rest, never in git.
- Set on **both** `web` and `worker` (they need the same environment):
  - `SECRET_KEY_BASE` — generate with `bin/rails secret`. Rails reads this
    straight from `ENV` before ever touching `config/credentials.yml.enc`
    (see `Rails::Application::Configuration#secret_key_base`), so there's no
    master key to manage for this app at all.
  - `FRONTEND_ORIGIN` — the deployed frontend's Railway URL (comma-separate
    if a custom domain is added later; see `config/initializers/cors.rb`).
  - `SIDEKIQ_USER` / `SIDEKIQ_PASSWORD` — protects `/sidekiq` and
    `/letter_opener` once this is a real deployment, not just a demo.
  - `DATABASE_URL` / `REDIS_URL` — **do not set these by hand**. Railway
    injects them automatically once the Postgres/Redis plugins are attached
    to the service (Settings → Variables → "Add Reference").
- Set on **`frontend` only**, as a **build-time** variable:
  - `VITE_API_BASE_URL` — the deployed `web` service's Railway URL. This
    must be a build-time variable because Vite inlines
    `import.meta.env.VITE_*` into the JS bundle at build time — setting it
    as a runtime-only env var on the running container does nothing (see
    the comment at the top of `frontend/Dockerfile`). Railway passes a
    service's variables as Docker build args automatically, so no extra
    Railway configuration is needed beyond setting the variable.

## Migrations on deploy

- `backend/bin/docker-entrypoint` already runs `bin/rails db:prepare`
  automatically whenever the container's command is `./bin/rails server`
  (i.e. on the `web` service, not `worker` — see the entrypoint's own
  argument check) — so migrations run as part of every `web` deploy with no
  separate Railway "release phase" step needed.
- Migrations in this codebase are additive by convention (new nullable
  columns/tables) so the previous release's code keeps working correctly
  against the new schema during the brief window both are technically live
  — the standard expand/contract pattern. None of the current migrations
  rename or drop columns.
- Seed data (`db/seeds.rb`) is **not** run automatically on every boot in
  this Railway setup (unlike the local `docker-compose.yml`'s one-off
  `migrate` service) — real deployments shouldn't reseed on every release.
  Run it once after the first deploy via `railway run --service web bin/rails
  db:seed`.
- Railway's health check (`healthcheckPath: "/up"` in `backend/railway.json`)
  gates traffic cutover to the new release — a release that fails to boot
  never receives requests.

## Keeping web and worker both running

- `web` and `worker` are separate Railway services built from the same
  `backend/Dockerfile`, differing only in `deploy.startCommand`
  (`backend/railway.json` vs `backend/railway.worker.json` — see the table
  above). Each is supervised and auto-restarted by Railway independently
  (`restartPolicyType: "ON_FAILURE"` in both config files).
- `worker`'s config intentionally has no `healthcheckPath` — it has no HTTP
  surface to check — so its liveness is just "process still running,"
  which Sidekiq's own signal handling plus Railway's restart policy cover.
- Postgres/Redis are Railway-managed plugins with their own
  restart/failover, independent of the `web`/`worker` app services.

## Rollback plan

- Railway keeps every prior deployment for a service; rolling back is
  selecting an earlier deployment in the dashboard (or `railway rollback`
  via CLI) and redeploying that image — no rebuild needed, takes effect in
  under a minute.
- Because migrations are additive/backward-compatible by convention, rolling
  back the app code does **not** require a corresponding down-migration —
  older code simply ignores a newer column/table it doesn't know about. If a
  bad deploy ever did ship a destructive migration, the fix is to roll
  **forward** with a corrective migration rather than attempt a
  down-migration against a database other processes may already be writing
  to.
- Sidekiq job payloads here are plain ids + strings (see
  `TicketNotificationJob`), not serialized objects tied to a specific code
  version, so jobs enqueued by a bad release continue processing correctly
  after a rollback.

## What's already in the repo for this

- `backend/Dockerfile` — Puma alone (no Thruster), binds to `ENV["PORT"]`
  directly via `config/puma.rb`, matching Railway's single-`$PORT`-per-service
  model.
- `backend/railway.json` / `backend/railway.worker.json` — the `web`/`worker`
  service configs described above.
- `backend/config/database.yml` — uses `DATABASE_URL` directly when present
  (Railway), falls back to discrete `DB_*` vars (local `docker compose up`).
- `backend/config/initializers/cors.rb` — `FRONTEND_ORIGIN` accepts a
  comma-separated list.
- `frontend/Dockerfile` — multi-stage Vite build → static file server
  (`serve -s`, with SPA fallback so client-side routes like `/tickets/14`
  work on a direct load/refresh, not just client-side navigation).
- `frontend/railway.json` — the `frontend` service config.

## Bonus: live deployment

Not attempted for this submission — see the note above about the one-day
window. Given a live URL, this section would be updated with it.
