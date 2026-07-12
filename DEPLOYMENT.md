# Deployment Plan

No live deployment was attempted for this submission given the one-day
window, but here is concretely how I'd take it to production.

## Target platform: Fly.io

**Choice: Fly.io**, over Render or a plain VPS.

- It runs arbitrary Docker images directly — our existing multi-stage
  `backend/Dockerfile` needs no changes, unlike Render's buildpack-first
  model which would want more adaptation.
- `fly.toml` supports multiple **process groups** from one app (`web`,
  `worker`), which maps directly onto our `web`/`worker` docker-compose
  services — no separate "background worker" product tier needed (Render
  charges per background worker service; Fly just runs another process
  group on the same app).
- Built-in Postgres and Redis (Upstash-backed) apps that live in the same
  private network (`fly.internal`) as the app, with no separate networking
  setup, and a free/cheap tier sufficient for this scale.
- A plain VPS + nginx + systemd would work too, but means owning OS patching,
  TLS renewal, and process supervision by hand — not worth it for a system
  this size, and Fly gives most of that for free while staying simple enough
  to reason about (unlike, say, standing up a Kubernetes cluster).

## Secrets and environment variables

- **Never committed.** `.env` is gitignored everywhere; only `.env.example`
  (with clearly-labeled throwaway local defaults) is in the repo.
- In production, secrets are set via `fly secrets set SECRET_KEY_BASE=... \
  DB_PASSWORD=... SIDEKIQ_USER=... SIDEKIQ_PASSWORD=...` — Fly injects these
  as environment variables into the running machines, encrypted at rest, and
  a `fly secrets set` triggers a new release automatically so a secret
  rotation is itself a deploy, not a manual SSH-and-edit.
- `DATABASE_URL`/`REDIS_URL` are provided directly by Fly's managed
  Postgres/Redis attachments (`fly postgres attach`, `fly redis create`) —
  no hand-maintained connection strings.
- `RAILS_MASTER_KEY` is deliberately avoided: since `SECRET_KEY_BASE` is
  read directly from `ENV` before Rails ever falls back to
  `config/credentials.yml.enc`, there's no encrypted-credentials file (and
  therefore no master key) to manage at all for this app.

## Migrations on deploy (zero-downtime)

- Fly's `[deploy] release_command = "bin/rails db:migrate"` in `fly.toml`
  runs migrations in a one-off machine **before** the new `web`/`worker`
  release is promoted — if the migration fails, the deploy aborts and the
  previous release keeps serving traffic.
- Migrations in this codebase are additive by convention (new nullable
  columns/tables, backfilled separately from schema changes) so that the
  **old** code can still run correctly against the **new** schema during the
  brief window both are technically live — the standard expand/contract
  pattern. None of the current migrations rename or drop columns, so this is
  a non-issue today, but it's the rule I'd hold new migrations to.
- Fly performs rolling machine replacement with health checks (`GET /up`)
  gating traffic cutover, so a release with a broken boot never receives
  requests in the first place.

## Keeping web and worker both running

- Two Fly process groups in `fly.toml`:
  ```toml
  [processes]
  web    = "./bin/thrust ./bin/rails server"
  worker = "bundle exec sidekiq"
  ```
- Fly's supervisor restarts a crashed machine in either group automatically;
  `[[services]]`/health checks are only attached to the `web` group (the
  `worker` group has no HTTP surface to check, so it's monitored via Sidekiq's
  own process liveness + Fly's machine-level restart policy).
- Redis (for Sidekiq) and Postgres are both managed Fly apps with their own
  restart/failover behavior, independent of the `web`/`worker` app.

## Rollback plan

- `fly releases` keeps every prior release's image; `fly deploy --image
  <previous-release-image>` (or `fly releases rollback` once available for
  the app) redeploys the last known-good image in under a minute, no rebuild
  needed.
- Because `release_command` migrations are additive/backward-compatible, a
  rollback of the app code does **not** require a corresponding down-migration
  — the old code simply ignores the new column/table. If a bad deploy ever
  did ship a destructive migration, the fix is to roll forward with a
  corrective migration rather than attempt a down-migration against a
  database other processes may already be writing to.
- Sidekiq jobs enqueued by the bad release keep using the same job
  arguments/format across the rollback (job payloads are plain
  ids + strings here, not serialized objects tied to a specific code
  version), so in-flight jobs continue processing safely post-rollback.
