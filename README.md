# LendLoop

[![ci](https://github.com/sky0812/lendloop/actions/workflows/ci.yml/badge.svg)](https://github.com/sky0812/lendloop/actions/workflows/ci.yml)

Neighborhood tool-lending board. Take-home for Fluence.

Stack: Next.js (App Router) + Clerk + Convex + n8n, all TypeScript.

## Live demo

https://lendloop-demo-282.netlify.app

Next.js on Netlify, a separate Convex production deployment with seed data, Clerk dev instance. n8n is not hosted for the demo: `N8N_REQUEST_WEBHOOK_URL` is not set on the production deployment, so `notify` logs a warning and skips. Notifications and overdue reminders run in the local setup below, the screenshots show them. Reviewer logins are in the application email.

## Screenshots

Running the full stack needs Clerk, Convex and n8n, so here is what it looks like with seed data.

| Public page | Browse (signed in) |
| --- | --- |
| ![public page](docs/screenshots/01-landing.png) | ![browse](docs/screenshots/02-browse.png) |
| **My requests, overdue loan with reminder from n8n** | **Incoming requests** |
| ![my requests](docs/screenshots/03-my-requests.png) | ![incoming](docs/screenshots/04-incoming.png) |
| **Admin: all loans + audit log** | **Mobile** |
| ![admin](docs/screenshots/05-admin.png) | ![mobile](docs/screenshots/06-mobile.png) |

## What it does

- Public page lists available tools by name and category only. Owner info is hidden until you sign in.
- Signed-in users can list tools (name, category, condition, description), request to borrow another neighbor's tool for a date range, approve or decline incoming requests, and mark loans as returned.
- Admins can delete any listing, see all loans and mark a lender as a trusted lender. Admin is a Convex-side role (see "Grant admin" below).
- Every state change (request created, approved, declined, cancelled, loan returned, listing created or deleted, trust changes, reminder write-backs from n8n) goes to an `auditLog` table in the same transaction as the change. Admins see the last 50 entries on `/admin`.
- n8n runs the automations. Two workflows plus one error workflow:
  - **Request Notification**: receives a webhook from Convex on new/approved/declined requests, fetches back only what the notification needs (recipient email, tool name, dates), logs a mock email. `docker compose logs n8n` shows them.
  - **Overdue Reminders**: daily cron, pulls overdue loans from Convex, logs a mock reminder for each, writes the result back to Convex `reminderLog` with an idempotency key.
  - **Errors**: subscribed as the error workflow; logs failures with execution id so nothing falls silent.

## Architecture

```
  Browser ─────────┐
                   │ Clerk session (JWT)
                   ▼
            Next.js App Router
           (public page + SSR auth)
                   │
                   │ Convex client (WebSocket, JWT forwarded)
                   ▼
                Convex
      ┌──────────────┬─────────────┐
      │ queries/     │ HTTP routes │
      │ mutations    │ (/r/*)      │
      │ (RBAC)       │ HMAC-signed │
      └──────┬───────┴──────┬──────┘
             │              │
             │ scheduler    │ POST  (daily cron / webhook)
             ▼              │
       internalAction       │
       (HMAC sign) ─────────┼─────────────────► n8n
                            │               (webhook + schedule)
                            ◄─────────────────┤
                              HMAC-signed
                              write-back
```

## Local setup

Prereqs: Node 22+, Docker Desktop (for self-hosted n8n), a Clerk account, a Convex account.

### 1. Clone and install

```
git clone https://github.com/sky0812/lendloop.git
cd lendloop
npm install
```

### 2. Clerk

1. Create an application at https://dashboard.clerk.com (any name).
2. Copy **Publishable Key** and **Secret Key** into `.env.local` (see `.env.local.example`).
3. In Clerk dashboard open **Configure > JWT templates**, click **New template**, pick **Convex**. Clerk pre-fills it with the right claims. Copy the **Issuer** value and paste it as `CLERK_JWT_ISSUER_DOMAIN` in `.env.local`.

### 3. Convex

```
npx convex dev
```

First run opens a browser, you log in and pick a project name (`lendloop`). The CLI writes `NEXT_PUBLIC_CONVEX_URL` and `CONVEX_DEPLOYMENT` into `.env.local` for you. Leave `npx convex dev` running in a terminal while you work: it watches `convex/` and deploys on change.

The Convex HTTP routes live at `${NEXT_PUBLIC_CONVEX_URL.replace('.convex.cloud', '.convex.site')}` plus the route path, e.g. `https://<slug>.convex.site/r/overdue`.

### 4. Shared secret

The repo ships with a placeholder `LENDLOOP_WEBHOOK_SECRET` in `.env.local`. Replace it with a fresh 32-byte hex value and also put it into `n8n/.env` (see step 5). This secret signs every webhook in both directions.

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. n8n (self-hosted via Docker)

```
cp n8n/.env.example n8n/.env
# edit n8n/.env:
#   LENDLOOP_WEBHOOK_SECRET must match .env.local
#   CONVEX_HTTP_URL is your https://<slug>.convex.site base
#   N8N_ENCRYPTION_KEY is any 32-byte hex, used by n8n to encrypt credentials at rest
cd n8n
docker compose up -d
docker compose exec n8n n8n import:workflow --separate --input=/workflows
docker compose exec n8n n8n update:workflow --id=LendLoopRequest1 --active=true
docker compose exec n8n n8n update:workflow --id=LendLoopOverdue1 --active=true
docker compose restart n8n
```

Compose mounts `n8n/workflows` read-only at `/workflows`. Import goes through the CLI on purpose: it keeps the fixed workflow ids, and both live workflows point at the error workflow by id (`LendLoopErrors01`). Import through the UI gives every workflow a new id and that link breaks. The error workflow does not need to be active.

Code nodes sign and verify HMAC with Node's `crypto`, so compose sets `NODE_FUNCTION_ALLOW_BUILTIN=crypto`. Without it n8n blocks the module and every run fails on the first Code node. Compose also sets `CODE_ENABLE_STDOUT=true` so the mock emails land in `docker compose logs n8n`, and prunes execution history after 7 days (`EXECUTIONS_DATA_PRUNE`, `EXECUTIONS_DATA_MAX_AGE=168`).

Open http://localhost:5678 and create the owner user on first launch to see the executions.

The webhook URL for the request notification is `http://localhost:5678/webhook/lendloop-request`. If you change the path or host, update `N8N_REQUEST_WEBHOOK_URL` in Convex env and restart `npx convex dev`.

### 6. Wire Convex to n8n

The Convex internal action reads `N8N_REQUEST_WEBHOOK_URL` and `LENDLOOP_WEBHOOK_SECRET` at runtime. Convex env vars live in the dashboard, not in `.env.local`:

```
npx convex env set N8N_REQUEST_WEBHOOK_URL http://host.docker.internal:5678/webhook/lendloop-request
npx convex env set LENDLOOP_WEBHOOK_SECRET <same hex you used everywhere else>
```

Convex dev runs in the cloud, so it needs a URL it can reach. For local testing against a Docker-hosted n8n, expose n8n with a tunnel like `cloudflared tunnel --url http://localhost:5678` and set `N8N_REQUEST_WEBHOOK_URL` to the tunnel URL + `/webhook/lendloop-request`.

### 7. Run

```
npm run dev         # terminal 1
npx convex dev      # terminal 2 (if not already running)
docker compose -f n8n/docker-compose.yml up   # terminal 3 (if not already)
```

Visit http://localhost:3000.

### Grant admin

By default new users get `role: "user"`. To promote yourself, open the Convex dashboard, go to the `users` table, find your row by clerkId, and set `role` to `"admin"`.

### Seed data

Once you are admin:

```
npx convex run seed:run
```

It wipes everything except the admin and adds 3 neighbors (Anna is a trusted lender), 7 tools, requests in every status, an active loan both ways, an overdue loan with yesterday's reminder, and a returned loan.

To sign in as a neighbor, create the Clerk users `anna+clerk_test@example.com`, `bartek+clerk_test@example.com` and `celina+clerk_test@example.com` (Clerk test emails, verification code is always `424242`) and pass their Clerk ids:

```
npx convex run seed:run '{"clerkIds":{"anna":"user_...","bartek":"user_...","celina":"user_..."}}'
```

## Tests

```
npm test            # vitest + convex-test, runs Convex functions against an in-memory backend
npm run typecheck   # Next app and Convex functions
```

`tests/rbac.test.ts` calls the real queries and mutations as different users: public list has no owner fields, users cannot edit, delete or approve on someone else's tool, admin-only functions reject regular users, a lent-out tool cannot be approved twice, request views never return another user's email or role.

`tests/webhooks.test.ts` hits the Convex HTTP routes the way n8n does (signing with `node:crypto`, same as the Code nodes): unsigned, tampered and replayed requests get 401, the overdue endpoint returns only the fields the reminder needs, the reminder write-back is idempotent, `/r/request` returns the email of the event's recipient and nobody else.

GitHub Actions runs typecheck, tests and `next build` on every push.

## Env vars

In `.env.local` (Next + Convex dev CLI):

| key | source | used by |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk dashboard | Next.js client |
| `CLERK_SECRET_KEY` | Clerk dashboard | Next.js proxy (`proxy.ts`) |
| `CLERK_JWT_ISSUER_DOMAIN` | Clerk JWT template issuer | `convex/auth.config.ts` |
| `NEXT_PUBLIC_CONVEX_URL` | written by `convex dev` | Next.js client |
| `CONVEX_DEPLOYMENT` | written by `convex dev` | Convex CLI |
| `LENDLOOP_WEBHOOK_SECRET` | generated locally | HMAC in `lib/hmac.ts` and `convex/_hmac.ts` |
| `N8N_REQUEST_WEBHOOK_URL` | n8n webhook URL | reference only; Convex reads its own copy |

In Convex deployment env vars (`npx convex env set ...`):

| key | required |
| --- | --- |
| `LENDLOOP_WEBHOOK_SECRET` | yes, same value as the rest |
| `N8N_REQUEST_WEBHOOK_URL` | yes |

In `n8n/.env` (docker compose):

| key | required |
| --- | --- |
| `LENDLOOP_WEBHOOK_SECRET` | yes, same value |
| `CONVEX_HTTP_URL` | yes, `https://<slug>.convex.site` |
| `N8N_ENCRYPTION_KEY` | yes, 32-byte hex, encrypts n8n credentials at rest |

## Security and data-minimization decisions

- **RBAC in Convex functions, not just the UI.** Every mutation calls `requireUser(ctx)` or `requireAdmin(ctx)` which resolves the Clerk JWT to a `users` row and checks role and ownership. The UI also hides buttons based on role, but if a user crafts a direct mutation call it still gets rejected on the server.
- **Clerk JWT -> Convex identity.** `convex/auth.config.ts` points at the Clerk issuer. Convex verifies the signature itself; the Next app only forwards the token.
- **HMAC on every webhook, both directions.** The shared secret is in env vars only. Each request carries `x-lendloop-signature` (hex HMAC-SHA256 of `${timestamp}.${body}`) and `x-lendloop-timestamp` (unix seconds). Verifiers reject if the timestamp is more than 5 minutes off from server time, which gives replay protection without needing a nonce store. Comparison uses `crypto.subtle.verify` or `timingSafeEqual`.
- **Minimal webhook payloads.** Convex sends only `{ requestId, event }` to n8n. n8n then calls back to `/r/request` (also HMAC-signed) with the same pair and gets the recipient of that event only: the lender's email for `created`, the borrower's for `approved` / `declined`, plus tool name and dates. The other party's email never leaves Convex. The overdue endpoint returns borrower email, tool name and dates, no names. In a production tenant that email would be pulled via a signed lookup per loan the same way, keeping the fan-out endpoint narrow.
- **No personal data in logs.** n8n Code nodes mask emails before logging (`a***@example.com`). n8n still stores execution data with the fetched email, so it is pruned after 7 days; in production I would also set `EXECUTIONS_DATA_SAVE_ON_SUCCESS=none` and keep only failed runs.
- **Clients get only what they render.** Request and loan queries return the other party as `{ _id, name, trusted }`. No email, Clerk id or role goes to the browser for someone else's account.
- **Audit log.** `auditLog` rows store actor user id, action, target id and a short non-personal detail (tool name, dates). Written inside the same Convex transaction as the change, so a change cannot happen without its log row. Reminder write-backs from n8n are logged with actor `n8n`, including the ones the idempotency check ignored.
- **Correlation id across the loop.** `notify.ts` sends `x-lendloop-correlation-id` with the webhook. n8n carries it through every node, sends it back on the `/r/request` call and prints it in the mock email log. Scheduled runs use `n8n-<execution id>`. Convex logs every accepted and rejected webhook as JSON with that id and the reject reason, so one grep links a Convex log line, an n8n execution and the email.
- **Idempotent write-back.** `reminderLog` has a unique compound key `(loanId, dateKey)`. The `recordReminder` mutation checks for an existing row and returns `{ duplicated: true }` without inserting. If the n8n run retries, or if someone kicks the daily workflow twice by hand, the borrower still gets exactly one reminder per day per loan.
- **Error workflow.** Both active workflows set `LendLoop - Errors` (id `LendLoopErrors01`) as `errorWorkflow`. Any failed node routes to that workflow, which logs `workflow`, `execution id`, `node name`, and the error message. Nothing fails silently.
- **Retries at the HTTP step.** Each outbound HTTP Request node is set to 3 tries with a 2-second gap. Because the receiving endpoint is idempotent, retries are safe.
- **No secret in exported JSON.** The workflow JSONs reference `$env.LENDLOOP_WEBHOOK_SECRET` and `$env.CONVEX_HTTP_URL`. The exported files carry no secret values; the secret lives only in `n8n/.env` and in Convex env.
- **Cookies and CSRF.** Clerk session cookie is httpOnly and SameSite by default. Mutations are called through the Convex client with the JWT in the `Authorization` header, not through arbitrary cross-site forms.
- **Security headers.** `next.config.ts` sets HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` and a locked-down `Permissions-Policy`, and drops `X-Powered-By`.

## What I would change for production

- **Real notification channel.** Replace the mock `console.log` in the n8n Code node with a Gmail / Postmark / Slack node. Credentials go into n8n's credential store (encrypted with `N8N_ENCRYPTION_KEY`) and the workflow stays the same.
- **Persistent n8n with Postgres.** The current compose stores workflow state in a Docker volume with SQLite. For production, switch to `DB_TYPE=postgresdb` and point it at a managed Postgres, and run n8n behind a TLS reverse proxy (Traefik, Caddy, or an AWS ALB).
- **Rotate the shared secret on a schedule.** Support two valid secrets at once (`_PRIMARY` and `_PREVIOUS`) for a grace window, roll via Convex env + n8n env + Next env in that order.
- **Clerk production instance.** Switch from `pk_test_` to `pk_live_`, lock down allowed origins and redirect URLs in Clerk, enable MFA for admin accounts.
- **Convex production deployment.** `npx convex deploy` on CI, keep `dev` on branch previews. Separate Clerk JWT template per environment.
- **Rate limiting.** Per-IP rate limit in `proxy.ts` using Upstash or an edge store. Also throttle the public query so a scraper cannot pull the entire listings table in a loop.
- **CSP.** The other headers are on. A `Content-Security-Policy` with nonces for Clerk and the Convex WebSocket is the missing one.
- **Audit log off the main database.** Stream `auditLog` to append-only storage (S3 with Object Lock or CloudTrail Lake) so an admin with database access cannot rewrite history. Also log denied admin calls, which today only show up as thrown errors in Convex logs.
- **Observability.** Datadog or Sentry on the Next app for frontend errors and server traces, n8n executions pushed to the same backend via its built-in webhook, Convex logs forwarded to the shared store. The correlation id is already in every log line, so the three sources join on it.
- **Backups and retention.** Convex dashboard supports point-in-time recovery; enforce a 30-day minimum. For the reminder log, keep 90 days and then archive.
- **Zod on Convex HTTP bodies.** Convex `v.*` validators cover internal mutations; a Zod layer on top of HTTP bodies would give better messages back to n8n and easier testing.
- **Type-safe HTTP contracts.** Right now the n8n side builds JSON by hand. In production I would ship a small `@lendloop/contracts` package with Zod schemas shared between Convex HTTP and the n8n Code nodes, so a payload change breaks both sides at the same time.

## Project layout

```
app/                    Next.js App Router pages
  page.tsx              public landing + public tool list
  listings/             browse all tools, new tool form (auth)
  my/listings           tools I own
  my/requests           my borrow requests + tools I borrowed
  my/incoming           requests on my tools + tools I lent out
  admin/                admin panel (checked server-side)
  sign-in / sign-up     Clerk-hosted pages
components/             React client components
convex/
  schema.ts             tables + indexes
  users.ts              user bootstrap + role helpers
  tools.ts              listings
  requests.ts           borrow requests + mutations that trigger notify
  requestsInternal.ts   internal detail lookup for HTTP endpoint
  loans.ts              loans, mark-returned, overdue list, reminder log
  notify.ts             internalAction: sign payload, call n8n webhook
  http.ts               HTTP routes consumed by n8n (/r/overdue etc.)
  audit.ts              audit log writer + admin query
  auth.config.ts        Clerk JWT issuer wiring
  _hmac.ts              Web Crypto HMAC helpers
lib/hmac.ts             Node-side HMAC helpers (same scheme)
n8n/
  docker-compose.yml    self-hosted n8n
  .env.example          sample n8n environment
  workflows/            importable workflow JSONs
tests/                  vitest + convex-test: RBAC, HMAC, idempotency, data minimization
docs/screenshots/       README images
.github/workflows/      CI: typecheck, tests, build
proxy.ts                Clerk middleware; keeps /, /sign-in, /sign-up public
```

## Known trade-offs

- The Admin link only shows for admins, but `/admin` is still reachable by URL for any signed-in user. The server checks the role and the page shows an empty state. I think that is a cleaner reviewer experience than a 403.
- There is no email verification flow on top of Clerk. Clerk's default handles that.
- Date math uses plain strings `YYYY-MM-DD` (timezone-agnostic by design). The overdue check treats "today" as a server UTC day. For a real neighborhood app with everyone in the same timezone that is fine; across timezones the cron would need to be per-tenant.
