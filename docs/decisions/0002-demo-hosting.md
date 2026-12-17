# 0002. Demo hosting: one Render service, with Sentry

- **Status:** Accepted
- **Date:** 17 December 2026
- **Settles:** the Phase 0 items "Error tracking with Sentry" and "Demo deployment", and changes the "Hosting (demo)" row in the [product plan](../PRODUCT_PLAN.md#6-architecture)

## 1. Context

The product plan put the demo's frontend on Vercel or Cloudflare Pages and the API on Render or Railway. Since then, sign-in has settled on an httpOnly, SameSite=Lax session cookie ([decision 0001](0001-auth-library.md)). On two domains, such as `hirengo.vercel.app` and `hirengo.onrender.com`, that cookie becomes third-party: browsers block it, and keeping it would need SameSite=None, CORS with credentials and extra CSRF checks. Decision 0001 planned to avoid that with a rewrite from the client's host to the API.

The demo has to be free, deploy itself from `master`, run on HTTPS close to India, and be easy for one person to run.

## 2. Options considered

| Option | For | Against |
| :-- | :-- | :-- |
| A static host for the app, with `/api` rewritten to Render | The app's files come from a CDN | Two services and two sets of settings. Every API call takes two hops, and the API still sleeps on Render's free plan |
| **One Render web service that serves the app and the API** | One address, a first-party cookie, one deploy and one place for security headers. Express already runs the API | The app's files come from one server in Singapore, not a CDN. The free service sleeps when idle |

## 3. Decision

**One Render web service**, described in [`render.yaml`](../../render.yaml):

- **Build:** install the client with its build tools, build it, then install the server without development tools.
- **Start:** `node server/src/server.js`. In production the server needs `client/dist` and serves it:
  - files in `/assets` are cached for a year, since their names change with every build;
  - every other page path gets `index.html`, checked again on each visit;
  - `/api` and missing files keep the JSON 404.
- **Service:** free plan, Singapore, Node 22 like CI, health check at `/api/health`, and a deploy only after the GitHub checks pass.
- **Address:** `CLIENT_URL` when set, otherwise Render's `RENDER_EXTERNAL_URL`. Production refuses to start without one.
- **Visitor address:** Express works it out from Render's proxy header (`TRUST_PROXY=1`) and passes it to Better Auth in a header of our own, replacing any value a client sends. Better Auth skips a forwarded header that lists more than one address, and its sign-in limits would then fall back to one bucket shared by every visitor.
- **Database:** the same Atlas cluster with a separate `hirengo-demo` database and its own database user, which can read and write that database only. It is seeded from a laptop, because the free plan has no shell.
- **Headers:**
  - A Content-Security-Policy built from the served `index.html`: scripts come only from the site, and its inline theme script is allowed by hash.
  - The browser may send error reports to the Sentry project's address.
  - `upgrade-insecure-requests` on HTTPS.
  - Session cookies are Secure whenever the site is on HTTPS. This is now set explicitly, not left to the library's default.

**Sentry**, with two projects (Node.js and React), each off until its DSN is set:

- **Server:** errors only, with no tracing and no load-time patching of modules. Our error handler reports server errors (5xx), tagged with the request id from the log line and the error reply. It runs after the handler has told bad input apart from real failures; Sentry's own Express capture would report some validation errors too. Startup failures and uncaught exceptions are reported as well.
- **Browser:** a separate 32 KB (gzipped) chunk that loads when the browser is idle, and only in builds made with `VITE_SENTRY_DSN`. Without it the main bundle is unchanged.
- **Data sent:** the error, the commit and where it happened. Not sent:
  - user details, cookies, request and response bodies, or response headers;
  - any request header except four harmless ones;
  - the query keys `token`, `code`, `email` and `callbackURL` (and `next` in the browser);
  - local variables.

## 4. Consequences

- **Free plan limits:**
  - the service sleeps after 15 minutes without visits, and waking takes up to a minute;
  - free services share 750 hours a month;
  - there is no shell;
  - rollbacks go back at most two deploys.
- **Decision 0001's gaps:**
  - "Cookies across domains" is closed: there is only one domain.
  - "No email provider yet" moves to Phase 1, where the sign-up pages need it. Until then the demo's accounts are already confirmed, and sign-up or password reset cannot send email.
- **Browser stack traces are minified** until source maps are uploaded. That needs Sentry's Vite plugin and an auth token in CI, and can come later.
- **Moving the app to a CDN later** means setting `CLIENT_URL`, adding the `/api` rewrite and letting the server start without `client/dist`.
- **Going live** still follows the [go-live checklist](../PRODUCT_PLAN.md#9-go-live-checklist).
