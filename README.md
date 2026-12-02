# LendLoop

Neighborhood tool-lending board. Take-home for Fluence.

Stack: Next.js (App Router) + Clerk + Convex + n8n, all TypeScript.

## Status (2026-12-02)

> Note to self: full end-to-end test is still pending, do it tomorrow before sending the email. Hit every path listed under "built" below, click-through as admin and as the seeded neighbors angle (can verify RBAC by watching rejections in Convex logs).

Built and on `main`:

- Next.js 16 scaffold, Tailwind 4, TypeScript, Clerk Core 3 wired through middleware + `ConvexProviderWithClerk`.
- Clerk JWT template `convex` created, Convex `auth.config.ts` matches the issuer, `useConvexAuth` guards on every authenticated query so no "not authenticated" race on first load.
- Convex schema: `users` (with role + trusted), `tools`, `requests`, `loans`, `reminderLog` with a compound index for idempotency.
- Convex mutations: ownership + role checks server-side (`requireUser`, `requireAdmin`); scheduler kicks the `notify` action on request state changes.
- Convex HTTP routes `/r/overdue`, `/r/request`, `/r/reminder-sent`, HMAC-verified.
- Shared HMAC helper (Web Crypto side for Convex isolate, Node side for anywhere else), timestamp tolerance for replay protection.
- n8n self-hosted via `docker-compose`, 3 workflows imported and activated (request notification, overdue reminders daily cron, error workflow). HTTP retries (3 tries, 2s gap), error workflow referenced by name.
- Local Cloudflare quick tunnel + `N8N_REQUEST_WEBHOOK_URL` set on Convex env, end-to-end reachable (verified with signed/unsigned POST smoke tests).
- Seed mutation `seed:run`: 3 neighbors, 7 tools, pending/approved/declined/cancelled requests, active + overdue + returned loans, reminder log entry for the overdue loan.
- UI pass: amber/stone palette, lucide icons, sticky header, hero section, card primitives (Badge, Button, Card, Empty, Skeleton, Logo), skeleton loaders, polished empty states, click-outside + Esc on modal, mobile-friendly nav.
- Public landing CTA is auth-aware (Browse / List when signed in, Sign in when not).
- Repo hygiene: `.env.local` ignored, `AGENTS.md` / `CLAUDE.md` / `.agents/` / `.claude/` / `skills-lock.json` / `convex/_generated/ai/` all gitignored. No secrets in workflow exports.

Open items for the final test pass:

- Full happy path: sign up second Clerk user, request → approve → mark returned, confirm notify webhook fires in n8n executions tab.
- Manually trigger the overdue reminder workflow, confirm new `reminderLog` row shows up on the overdue seeded loan and the ReminderStrip updates.
- Re-run seed and confirm the app still looks correct.
- Try an admin action as a non-admin: should be rejected server-side.
- Mobile layout eyeball check.
- Confirm HMAC rejection: hit `/r/overdue` without a signature, expect 401.

## What it does

- Public page lists available tools by name and category only. Owner info is hidden until you sign in.
- Signed-in users can list tools (name, category, condition, description), request to borrow another neighbor's tool for a date range, approve or decline incoming requests, and mark loans as returned.
- Admins can delete any listing and mark a lender as a trusted lender. Admin is a Convex-side role (see "Grant admin" below).
- n8n runs the automations. Two workflows plus one error workflow:
  - **Request Notification**: receives a webhook from Convex on new/approved/declined requests, fetches the request detail back from Convex over HTTP, logs a mock email.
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

Prereqs: Node 20+, Docker Desktop (for self-hosted n8n), a Clerk account, a Convex account.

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
```

Open http://localhost:5678, create the owner user on first launch, then in the UI:

- **Workflows > Import from File** and import:
  - `n8n/workflows/error-workflow.json`
  - `n8n/workflows/request-notification.json`
  - `n8n/workflows/overdue-reminders.json`
- Activate the request-notification and overdue-reminders workflows. The error workflow does not need to be activated; it is referenced by name from the other two.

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

## Env vars

In `.env.local` (Next + Convex dev CLI):

| key | source | used by |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk dashboard | Next.js client |
| `CLERK_SECRET_KEY` | Clerk dashboard | Next.js middleware |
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
- **Minimal webhook payloads.** Convex sends only `{ requestId, event }` to n8n. n8n then calls back to `/r/request` (also HMAC-signed) to get the detail it needs. The webhook body itself leaks nothing useful on its own; the receiver re-pulls through an authenticated endpoint. The overdue endpoint returns borrower email so the reminder workflow can send real email; in a production tenant that email would be pulled via a signed lookup per loan the same way, keeping the fan-out endpoint narrow.
- **Idempotent write-back.** `reminderLog` has a unique compound key `(loanId, dateKey)`. The `recordReminder` mutation checks for an existing row and returns `{ duplicated: true }` without inserting. If the n8n run retries, or if someone kicks the daily workflow twice by hand, the borrower still gets exactly one reminder per day per loan.
- **Error workflow.** Both active workflows reference `LendLoop - Errors` as `errorWorkflow`. Any failed node routes to that workflow, which logs `workflow`, `execution id`, `node name`, and the error message. Nothing fails silently.
- **Retries at the HTTP step.** Each outbound HTTP Request node is set to 3 tries with a 2-second gap. Because the receiving endpoint is idempotent, retries are safe.
- **No secret in exported JSON.** The workflow JSONs reference `$env.LENDLOOP_WEBHOOK_SECRET` and `$env.CONVEX_HTTP_URL`. The exported files carry no secret values; the secret lives only in `n8n/.env` and in Convex env.
- **Cookies and CSRF.** Clerk session cookie is httpOnly and SameSite by default. Mutations are called through the Convex client with the JWT in the `Authorization` header, not through arbitrary cross-site forms.

## What I would change for production

- **Real notification channel.** Replace the mock `console.log` in the n8n Code node with a Gmail / Postmark / Slack node. Credentials go into n8n's credential store (encrypted with `N8N_ENCRYPTION_KEY`) and the workflow stays the same.
- **Persistent n8n with Postgres.** The current compose stores workflow state in a Docker volume with SQLite. For production, switch to `DB_TYPE=postgresdb` and point it at a managed Postgres, and run n8n behind a TLS reverse proxy (Traefik, Caddy, or an AWS ALB).
- **Rotate the shared secret on a schedule.** Support two valid secrets at once (`_PRIMARY` and `_PREVIOUS`) for a grace window, roll via Convex env + n8n env + Next env in that order.
- **Clerk production instance.** Switch from `pk_test_` to `pk_live_`, lock down allowed origins and redirect URLs in Clerk, enable MFA for admin accounts.
- **Convex production deployment.** `npx convex deploy` on CI, keep `dev` on branch previews. Separate Clerk JWT template per environment.
- **Rate limiting.** Per-IP rate limit in `middleware.ts` using Upstash or an edge store. Also throttle the public query so a scraper cannot pull the entire listings table in a loop.
- **CSP + security headers.** `Content-Security-Policy`, `Strict-Transport-Security`, `Referrer-Policy`, `X-Frame-Options`, and `Permissions-Policy` via `next.config.ts` headers.
- **Audit log.** Every state change (approve, decline, admin delete, mark trusted) writes a row to an `auditLog` table with actor clerkId, target id, and timestamp. Admin actions especially.
- **Observability.** Datadog or Sentry on the Next app for frontend errors and server traces, n8n executions pushed to the same backend via its built-in webhook, Convex logs forwarded to the shared store.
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
  auth.config.ts        Clerk JWT issuer wiring
  _hmac.ts              Web Crypto HMAC helpers
lib/hmac.ts             Node-side HMAC helpers (same scheme)
n8n/
  docker-compose.yml    self-hosted n8n
  .env.example          sample n8n environment
  workflows/            importable workflow JSONs
middleware.ts           Clerk middleware; keeps /, /sign-in, /sign-up public
```

## Known trade-offs

- The admin page is reachable at the URL for any signed-in user. The server checks the role and sends an empty state back if you are not admin. I think that is a cleaner reviewer experience than a 403; in production I would also hide the link in the header unless `role === "admin"`.
- There is no email verification flow on top of Clerk. Clerk's default handles that.
- Date math uses plain strings `YYYY-MM-DD` (timezone-agnostic by design). The overdue check treats "today" as a server UTC day. For a real neighborhood app with everyone in the same timezone that is fine; across timezones the cron would need to be per-tenant.
