# AI Usage Disclosure

## Tools used

**Claude Code** (Anthropic's CLI agent) was used for the full implementation
of this assignment — scaffolding the Rails API and React frontend from
scratch, writing the service objects/CanCanCan ability rules/Sidekiq
job/audit-log subscriber, the RSpec suite, `docker-compose.yml`, and these
docs. This matches the assignment's own framing (§1/§9): given the one-day
window, AI-driven implementation was the intended workflow, with a plan
reviewed and approved up front and the resulting code verified end-to-end
(RSpec, a full `docker compose up` from a clean state, and a real headless-
browser smoke test of both the admin and agent flows) rather than accepted
on faith.

## Moments the AI got something wrong

A few concrete cases where the first attempt was wrong and had to be
diagnosed and corrected, in the order they were hit:

1. **Pagy's API had moved on.** The plan assumed the long-standing classic
   `include Pagy::Backend` / `pagy(scope)` pattern. The gem actually
   installed was Pagy 43.x, a major rewrite that removed `Pagy::Backend`
   entirely in favor of a different API — the app raised `NameError:
   uninitialized constant Pagy::Backend` on the very first request. Fixed by
   inspecting the installed gem's actual `lib/` layout and pinning the
   Gemfile to `pagy "~> 8.6"`, the last major line with the classic API.

2. **Sidekiq's Web UI needs session middleware Rails' API-only mode strips
   out.** Mounting `Sidekiq::Web` at `/sidekiq` looked complete after adding
   basic-auth, but hitting it in the Dockerized (production-mode) app
   returned a 500 — `ActionDispatch`/Sinatra's session lookup had nothing to
   read because API-only apps don't load a session store by default. Fixed
   by adding `Sidekiq::Web.use Rack::Session::Cookie, ...` directly in
   `routes.rb`, which surfaced a second, smaller miss: Rack 3.x split session
   middleware out into its own `rack-session` gem, so that had to be added
   too before the fix actually worked.

3. **ActionMailer silently defaulted to real SMTP in production.**
   `delivery_method = :test` had been set in `development.rb` (so the dev
   server behaved), but the same setting was missed in `production.rb`. Since
   the Docker Compose stack runs `RAILS_ENV=production`, the Sidekiq
   notification job actually tried to connect to `localhost:25` and failed
   with `Errno::ECONNREFUSED` — invisible until testing the *containerized*
   stack specifically, not just the local dev server. Fixed by setting the
   same test delivery method in `production.rb`, matching the assignment's
   explicit "no real email delivery" scope.

4. **Vite's newest major pulled in an experimental bundler with a broken
   Windows install.** The scaffolded `vite@^8` defaulted to a rolldown-based
   build that failed with "Cannot find native binding" — a known npm
   optional-dependency resolution bug, not a project misconfiguration.
   Reinstalling node_modules (the error's own suggested fix) didn't help;
   the actual fix was downgrading to a stable `vite@^6` plus a compatible
   `@vitejs/plugin-react@^4`, rather than continuing to fight an experimental
   toolchain a day-one deadline has no time for.

5. **A pre-existing native Postgres service on the host shadowed the
   Docker container's port.** Local RSpec runs against a "dev" Postgres
   container on port 5432 failed with `password authentication failed`,
   which looked like a credentials bug in `database.yml`. It was actually an
   unrelated Windows-native Postgres service already bound to 5432,
   intercepting the connection before Docker's proxy ever saw it — confirmed
   by checking `Get-NetTCPConnection` for the port's actual owning process.
   Fixed by moving the dev containers to alternate host ports (5433/6380)
   rather than assuming the credentials themselves were wrong.

6. **`letter_opener_web`'s files weren't visible across containers.** After
   wiring up a "View this notification email" feature, the captured message
   never showed up at `/letter_opener` — the job (running in the `worker`
   container) wrote the file to its own local `tmp/letter_opener/`, but the
   page (served by the separate `web` container) reads from *its* local
   filesystem, which never saw the write. Fixed with a Docker named volume
   shared between `web`/`worker`; that then surfaced a follow-on `EACCES`,
   because Docker seeds a fresh named volume with root ownership by default
   while the app runs as a non-root user — fixed by pre-creating the
   directory with correct ownership in the Dockerfile before Compose ever
   mounts a volume there, so Docker's volume-seeding step copies the right
   ownership across.

7. **A CORS change quietly broke the mailer's ticket link.** Making
   `FRONTEND_ORIGIN` accept a comma-separated list (so CORS could allow both
   the Vite dev server and the Dockerized frontend at once) was a clean fix
   for CORS — but `TicketMailer` was *also* reading that same env var to
   build the "View ticket" link in outgoing emails, and naively joining a
   comma-separated value into a URL produces a broken one
   (`http://localhost:5173,http://localhost:4173/tickets/14`). Caught before
   it shipped by re-testing the notification-link feature after the
   unrelated CORS change, not by assuming an unrelated change couldn't have
   touched it — fixed by having the mailer take just the first origin in
   the list as the canonical app URL.

In each case the failure was diagnosed from the actual error/log output
(container logs, `NetTCPConnection`, gem source) rather than guessed at, and
the fix addressed the real cause rather than papering over the symptom.
