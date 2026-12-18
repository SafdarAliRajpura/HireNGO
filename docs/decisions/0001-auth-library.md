# 0001. Sign-in library: Better Auth

- **Status:** Accepted
- **Date:** 17 December 2026
- **Settles:** the open item "Which auth library to use" in the [product plan](../PRODUCT_PLAN.md#10-open-items)

## 1. Context

The product plan says sign-in uses a proven library: we never write our own password storage or sessions. The MVP spec asks for the following ([A1](../MVP_SPEC.md#a1-sign-up), T-01 to T-03, A-01 and [6.1](../MVP_SPEC.md#61-sign-in-and-sessions)):

- **Sign-up:** email and password, an account type (`talent` or `ngo`), an 18+ confirmation, and a verification email. Staff accounts come only from a server script.
- **Passwords:** at least 10 characters, checked against breached passwords.
- **Email links:** verification links last 24 hours and reset links 1 hour. Each works once, and a reset signs out every other session.
- **Google sign-in:** it links to an existing account with the same verified email.
- **Sessions:**
  - an httpOnly, Secure, SameSite=Lax cookie;
  - 30 days rolling for people, 12 hours for staff;
  - "Sign out everywhere".
- **Privacy:** no reply reveals whether an email is registered. After five failures in 15 minutes, that account waits 15 minutes.
- **Staff:** two-factor sign-in with an authenticator app is required.
- **Return links:** only paths on this site.
- **Data:** stored in MongoDB. Our API never returns sign-in data.

**The stack:**
- **Server:** Express 5 and Mongoose 9 on MongoDB Atlas, in plain JavaScript.
- **Client:** React 18.
- **Constraints:** there is no revenue, so ongoing cost matters, and the tests must run offline.

## 2. Options considered

| Option | Verdict |
| :-- | :-- |
| **Better Auth** | Open source (MIT) and runs inside our Express server. Comes with a MongoDB adapter, email and password, verification, reset, Google, a two-factor plugin, rate limits and a React client that supports React 18. **Trialled.** |
| Auth.js (`@auth/express`) | The Express package is still marked experimental. Its password provider is deliberately limited and comes without verification or reset flows, so we would write those ourselves. |
| Passport with express-session | Mature, but it only checks credentials. Verification, reset, two-factor, lockout and token storage would all be our own code, which the product plan rules out. |
| Lucia | Deprecated in 2025 and now a learning resource rather than a library. |
| Hosted (Clerk, Auth0, Firebase Auth) | Least code. But pricing grows with active users, people's data lives with a vendor, the sign-in screens are theirs, and tests cannot run offline. |

## 3. What the trial built

| File | What it does |
| :-- | :-- |
| `server/src/auth/auth.js` | The Better Auth configuration (section 4) |
| `server/src/auth/emails.js` | The text of the verification, "you already have an account" and reset emails |
| `server/src/services/mailer.js` | Collects emails in tests and logs them in development. In production it refuses to send until an email provider is set up. Brevo came later ([decision 0003](0003-email-provider.md)). |
| `server/src/middleware/auth.js` | `requireUser`: 401 without a session, 403 for a suspended account. `requireVerifiedEmail`: 403 until the email is confirmed. |
| `server/src/routes/me.routes.js`, `server/src/controllers/me.controller.js` | `GET /api/v1/me`, which returns only public account fields |
| `server/src/constants/accounts.js` | Account types, staff roles, statuses and password lengths |
| `server/src/app.js`, `server/src/server.js` | Serve Better Auth at `/api/v1/auth/*`, before `express.json()` because it reads the raw body |

## 4. The configuration in short

- **Storage:**
  - The MongoDB adapter on Mongoose's own connection, with plural collection names: `users`, `sessions`, `accounts`, `verifications` and `twoFactors`.
  - Multi-step writes use transactions. Atlas supports them, and the tests run a one-member replica set for the same reason.
  - The adapter creates its indexes, including a unique index on `users.email`.
- **Our fields on `users`:**
  - `accountType` is the only one a client may send, and only as `talent` or `ngo`.
  - `staffRole`, `status` and `ageConfirmedAt` are server-only.
  - A hook refuses sign-up without the 18+ confirmation and records when it was given.
  - Another hook stops anyone changing their account type later.
- **Email and password:**
  - Passwords of 10 to 128 characters.
  - The email must be confirmed before the first sign-in (see section 6).
  - Verification links last 24 hours and reset links 1 hour.
  - A reset signs out every session.
- **Sessions:**
  - The cookie is `hirengo.session_token`: httpOnly and SameSite=Lax, and Secure whenever the site runs on https.
  - Sessions last 30 days and are renewed once a day while in use.
- **Two-factor:** the TOTP plugin with the issuer "HireNGO".
- **Google:** switched on only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. It links to an existing account with the same verified email.
- **Rate limits (outside tests):**
  - sign-in: 20 per 15 minutes;
  - sign-up: 5 per hour;
  - reset requests: 5 per hour;
  - new verification emails: 1 a minute;
  - two-factor: 10 per 15 minutes.
- **Other sites:** requests must come from `CLIENT_URL`, and so must every return link. The check stays on in tests too: Better Auth turns it off there by default, so the configuration turns it back on.
- **Secret:** production refuses to start without `BETTER_AUTH_SECRET`. Development makes a random one with a warning, which signs everyone out on each restart.

## 5. What the tests show

`server/tests/auth.test.js` has 21 tests. They run against an in-memory MongoDB replica set and need no network.

| Requirement | Result |
| :-- | :-- |
| T-01: a `talent` account and a verification email | Passes. No session until the email is confirmed (section 6). NGO accounts work the same way. |
| T-02: no account without 18+ | 400 `VALIDATION_FAILED` with `fields.ageConfirmed`, and no user is stored |
| T-03: a registered email | Same status and response shape as a new email. The owner gets "You already have a HireNGO account". |
| Account types | `staff`, a `staffRole` or a missing type is refused. A `status` sent by the client is ignored. |
| Unique emails | A unique index, and two sign-ups for the same address at the same moment leave one account |
| Passwords | Fewer than 10 characters is refused. The stored password is a hash. |
| Confirming the email | Sign-in before confirming gives 403 and sends a fresh link. The link signs the person in and goes on to the return path, with an httpOnly, SameSite=Lax cookie. |
| Failed sign-ins | A wrong password and an unknown email get the same 401 body |
| Sign-out | The session ends and `/api/v1/me` answers 401 |
| Reset | Unknown addresses get the same 200 and no email. A reset link works once, signs out other sessions and replaces the old password. |
| Two-factor | Turns on with an authenticator code. Later sign-ins ask for a code and give no session until it is right. A wrong code is refused. |
| Other sites | A request from another origin gets 403, and so does a return link to another site |
| Account changes | A person can change their name, but not their account type or staff role |

The whole server suite, with these tests, passed three runs in a row.

## 6. Changes to the spec

- **Confirm the email before the first sign-in** (A1 and T-01). The spec had people signed in straight after sign-up. With that, a new email gets a session and a registered one cannot, so the reply would reveal which emails are registered, against T-03. Better Auth only hides this when sign-in waits for the confirmation link.
  - The new flow: after sign-up the person sees "Check your email". The link signs them in and opens onboarding.
  - Little is lost, because browsing roles needs no account.
- **CSRF** (8.1). Better Auth does not use CSRF tokens. It checks that requests come from the app's own origin, and the cookie is SameSite=Lax. Our own POST, PUT, PATCH and DELETE routes get the same origin check (section 7), instead of a token.

## 7. Gaps and how we close them

Better Auth does not cover these out of the box. None of them blocks the decision.

| Gap | Plan | When |
| :-- | :-- | :-- |
| No lockout per account. Limits are per IP address and path. | A hook on `/sign-in/email` counts failures per email address in a collection with a TTL index. It gives the same reply whether or not the address is registered. | Phase 1 |
| Staff sessions of 12 hours | A `session.create` database hook shortens `expiresAt` for staff | Phase 1 |
| Staff must use two-factor (A-01) | A `requireStaff` middleware answers 403 `TWO_FACTOR_SETUP_REQUIRED` until it is on, and the admin pages send staff to set it up | Phase 1 |
| Breached passwords | Better Auth's `haveIBeenPwned` plugin. It sends only the first five characters of the password's SHA-1 hash, and its tests stub the network. | Closed: on for sign-up and password reset, off in tests unless a test turns it on |
| Origin check on our own routes | A small middleware compares `Origin` (or `Referer`) with `CLIENT_URL` on every POST, PUT, PATCH and DELETE | Closed with the first such route (`PUT /api/v1/me/profile`): `sameOrigin.js` answers `403 ORIGIN_NOT_ALLOWED` on `/api`, and requests with neither header are refused too |
| A new Google user has no account type and no 18+ confirmation | Onboarding asks for both before anything else | Closed: Google sign-in returns to `/welcome`, which asks for the type, the 18+ box and the Terms, and `POST /api/v1/me/account-type` stores them once with the consents. Better Auth's `update-user` can no longer set the type, and every signed-in page sends an account without one to `/welcome` |
| Consents (Terms and Privacy versions) | Stored on `users` with the sign-up screens | Closed: sign-up needs `acceptedTerms: true`, and the versions and time are stored on `users` once the account is saved |
| Rate-limit counts live in memory | Fine for one server. Move them to the database if we ever run more than one. | When scaling |
| Client IP behind the host's proxy | Better Auth reads the first `x-forwarded-for` address. Set `advanced.ipAddress` to the host's trusted proxy, so the limits use the real address and it cannot be faked. | Demo deployment |
| Cookies across domains | SameSite=Lax cookies need the API on the same site as the client. The demo serves `/api` through the client's host with a rewrite, not from a second domain. | Closed: the demo serves the app and the API from one address ([decision 0002](0002-demo-hosting.md)) |
| No email provider yet | The production mailer refuses to send until one is configured. Development logs each email. A local mail catcher can come later. | Closed: Brevo over HTTPS ([decision 0003](0003-email-provider.md)) |
| A TOTP code can be used again within its 30-second window | Accepted for now: only staff use two-factor, and the password is still needed. Revisit if staff numbers grow. | Later |
| `requireUser` does not renew the session cookie | The client's session call renews it, so nothing to do | None |
| If two sign-ups for one address arrive at the same instant, the second gets 422 `FAILED_TO_CREATE_USER` instead of the usual reply | Accepted: it only happens in a same-moment race, and the unique index still keeps one account | None |

## 8. Decision

**Use Better Auth.** It meets the spec's sign-in requirements with the configuration above. The rest can be built with its hooks and plugins, so we write no password, session or token code of our own.

**Consequences:**
- **Ownership of the data:**
  - Better Auth owns the `sessions`, `accounts`, `verifications` and `twoFactors` collections.
  - `users` is shared: Better Auth writes the core fields, and ours are declared in `auth.js` so it knows them.
  - Profiles, organizations and the rest live in our own collections, keyed by user id.
- **Phase 1 work:**
  - the client screens, built with `better-auth/react`;
  - the items in section 7 marked Phase 1.
- **Upgrades:** stay on one minor version at a time. These tests guard the behaviour we rely on, such as the origin check that Better Auth turns off in tests by default.
- **Environment:**
  - Production needs `BETTER_AUTH_SECRET`.
  - `BETTER_AUTH_URL` is needed when the API's public address differs from `CLIENT_URL`.
  - Google needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from a Google Cloud project.
