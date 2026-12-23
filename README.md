<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.png">
  <img alt="HireNGO: jobs and volunteering with NGOs. Where people and causes are woven together." src="docs/banner-light.png" width="100%">
</picture>

<br />
<br />

**A web platform that connects NGOs with job seekers and volunteers.**

**[Try the live demo →](https://hirengo.onrender.com)**<br />
<sub>It runs on a free plan, so the first visit after a quiet spell takes about a minute to wake up.</sub>

<br />

<a href="#tech-stack"><img alt="React 18.3" src="https://img.shields.io/badge/React-18.3-f2a20c?style=flat-square&logo=react&logoColor=white&labelColor=1b1f4b"></a>
<a href="#tech-stack"><img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-f2a20c?style=flat-square&logo=vite&logoColor=white&labelColor=1b1f4b"></a>
<a href="#tech-stack"><img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind%20CSS-v4-f2a20c?style=flat-square&logo=tailwindcss&logoColor=white&labelColor=1b1f4b"></a>
<a href="#tech-stack"><img alt="three.js 0.187" src="https://img.shields.io/badge/three.js-0.187-f2a20c?style=flat-square&logo=threedotjs&logoColor=white&labelColor=1b1f4b"></a>
<a href="#tech-stack"><img alt="Express 5" src="https://img.shields.io/badge/Express-5-f2a20c?style=flat-square&logo=express&logoColor=white&labelColor=1b1f4b"></a>
<a href="#tech-stack"><img alt="MongoDB Atlas" src="https://img.shields.io/badge/MongoDB-Atlas-f2a20c?style=flat-square&logo=mongodb&logoColor=white&labelColor=1b1f4b"></a>
<a href="#prerequisites"><img alt="Node.js 20.19 or newer" src="https://img.shields.io/badge/Node.js-%E2%89%A5%2020.19-f2a20c?style=flat-square&logo=nodedotjs&logoColor=white&labelColor=1b1f4b"></a>
<a href="https://github.com/SafdarAliRajpura/HireNGO/actions/workflows/ci.yml"><img alt="CI status" src="https://github.com/SafdarAliRajpura/HireNGO/actions/workflows/ci.yml/badge.svg?branch=master"></a>
<a href="#completed-this-week"><img alt="Week 1: complete" src="https://img.shields.io/badge/week%201-complete-f6f1e7?style=flat-square&labelColor=1b1f4b"></a>

<br />
<br />

[Overview](#overview) · [The Thread](#the-thread) · [Tech stack](#tech-stack) · [Getting started](#getting-started) · [Deploy](#deploy-the-demo) · [Routes](#routes) · [Accessibility](#accessibility-and-reduced-motion) · [Completed this week](#completed-this-week) · [Placeholders](#placeholders-to-replace)

</div>

<br />

## Overview

HireNGO is a home for work that does good. NGOs can share paid roles and volunteering opportunities, and people who want to give their time, or build a career in the social sector, can find the causes that matter to them.

This repository is a MERN monorepo: a React single-page app in `client/` and an Express and MongoDB Atlas API in `server/`. Week 1 delivers the public face of the platform (a landing page, an About page, Terms and Privacy pages, a shared navbar and footer) and the API foundation that the job and volunteering features will build on.

<table>
  <tr>
    <td width="50%"><img src="docs/preview-light.png" alt="HireNGO landing hero in the day (khadi) theme: the headline 'Find meaningful work with NGOs that change lives', a job search bar and a loom of threads behind them"></td>
    <td width="50%"><img src="docs/preview-dark.png" alt="The same landing hero in the night (indigo) theme"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Day</b> · khadi</sub></td>
    <td align="center"><sub><b>Night</b> · indigo</sub></td>
  </tr>
</table>

## The Thread

The whole interface grows from one idea: **every person and every cause is a thread, and HireNGO weaves them together like cloth on a handloom.** Stitched borders, glowing knots, woven textures and a single marigold thread run through the design, in a warm khadi day theme and a deep indigo night theme. The motifs stay modern and quiet, so the idea is felt rather than spelled out.

| Section | What it does |
| :-- | :-- |
| **Navbar** | A transparent bar that turns into a floating pill once the page scrolls, and slips away while you read down the page. It holds a stitched-outline button, a day/night toggle, an account button and a mobile menu that keeps keyboard focus inside it. Visitors get Sign up and Log in; signed-in people get their avatar, a link to their workroom and Sign out. "Post a Job" leads NGOs to sign up, or to the posting wizard once signed in. |
| **Hero** | The headline rises word by word over a 3D loom of swaying warps, marigold wefts and glowing knots. Choosing a cause tag dyes the loom in that cause's colour, and the search bar leads to the jobs listing. |
| **Partner ribbon** | Twelve partner NGO logos on a tilted woven ribbon, in two rows sliding in opposite directions like warp and weft. It is pure CSS, pauses on hover or focus and has a "Pause logos" switch. |
| **Impact metrics** | NGOs, jobs and volunteers count up once, each over a small cloth that weaves itself row by row as its number grows. |
| **How it works** | A pinned, scroll-driven 3D journey: the thread passes through a needle (Search), twists with a second thread (Match), weaves into cloth (Join) and blooms (Impact). |
| **Scroll thread** | One marigold thread draws itself down the landing page as you scroll, looping past each heading on alternate sides. |
| **About, "The Weave"** | A weave header that drifts with the pointer, mission and vision cards tied by a knotted thread, values as fabric swatches that turn over, a story timeline stitched on scroll and advisor cards that tilt toward the cursor. |
| **Terms and Privacy** | Readable legal pages with a sticky contents list that follows the reader along a thread, a reading-progress bar and an "On this page" box on small screens. |
| **Footer** | A deep indigo band that opens with a woven selvedge. It has link columns, social links, a newsletter sign-up with inline validation and a giant cropped wordmark. |
| **Page transitions** | Internal links close a curtain of indigo threads over the page and part it on the new one. Focus moves to the new page's content and its title is announced. |
| **Needle cursor** | On a mouse or trackpad, a small needle dot trails a fading thread and becomes a stitched ring over links and buttons. |
| **Loading screen** | Threads spiral in from the edges and are pulled into a glowing knot, which blooms into the woven-H logo with the wordmark and a progress thread that fills as the page loads. Then the screen unweaves row by row, each row trailing a marigold thread. Later loads in the same session get a shorter version. |
| **Indigo dip** | Switching to night dips the page in indigo: the dye rises from the bottom behind a soft, sloshing line and creeps up the threads ahead of it. Switching to day lifts the cloth out and the dye drains away from the top. |

Reusable motifs live in `client/src/components/thread/`: `StitchBorder`, `ThreadUnderline`, `Knot`, `WovenPattern`, `ScrollThread`, `Selvedge`, `StitchLine`, `ThreadLine`, `LooseThread` and `TyingKnot`.

<details>
<summary><b>Design tokens</b></summary>

<br />

<img src="docs/palette.png" alt="HireNGO colour palette: day (khadi) and night (indigo) theme tokens, plus a dye colour for each cause" width="100%">

- **Colour.** CSS variables switch with `data-theme` on `<html>` and are exposed to Tailwind as `bg-bg`, `text-fg`, `text-accent-ink` and so on. `accent-ink` keeps marigold text at WCAG AA contrast on khadi. Each cause has its own dye colour in `client/src/data/categories.js`.
- **Type.** Fraunces, with its soft and "wonky" axes, sets the headings, and emphasis words turn italic and marigold. Manrope handles body text and UI.
- **Surfaces.** Cards lift on hover and reveal a stitched hem, primary buttons catch a "thread pull" shine, and a faint grain gives every page a handmade, fabric feel.
- **Motion.** Sections fade and rise into view with a gentle stagger, and Lenis smooths scrolling. Every animation has a reduced-motion fallback.

</details>

## Tech stack

| Layer | Package | Version |
| :-- | :-- | :-- |
| **UI** | `react`, `react-dom` | 18.3.1 |
| | `react-router` | 7.18.7 |
| **Build** | `vite` | 8.4.4 |
| | `@vitejs/plugin-react` | 6.3.1 |
| **Styling** | `tailwindcss`, `@tailwindcss/vite` | 4.3.5 |
| | `@fontsource-variable/fraunces`, `@fontsource-variable/manrope` | 5.3.2 |
| **Motion and 3D** | `motion` | 15.0.3 |
| | `lenis` | 1.3.30 |
| | `three` (raw three.js, no React wrapper) | 0.187.0 |
| **Icons** | `lucide-react` | 1.92.0 |
| | `@icons-pack/react-simple-icons` | 13.16.0 |
| **Linting** | `oxlint` (client and server) | 1.98.0 |
| **API** | `express` | 5.3.0 |
| | `cors` | 2.8.6 |
| | `dotenv` | 18.0.10 |
| | `nodemon` (development) | 3.1.14 |
| **Validation** | `zod` | 4.6.7 |
| **Security** | `helmet` | 8.3.1 |
| | `express-rate-limit` | 8.7.6 |
| **Logging** | `pino`, `pino-http` | 10.4.0, 11.0.0 |
| | `pino-pretty` (development) | 13.2.0 |
| **Database** | `mongoose`, with MongoDB Atlas | 9.13.6 |
| **Sign-in** | `better-auth`, with its MongoDB adapter | 1.7.30 |
| | `mongodb` (the driver Mongoose uses, shared with the sign-in library) | 7.9.1 |
| **Testing** | `vitest` (client and server) | 4.1.12 |
| | `supertest` | 7.3.2 |
| | `mongodb-memory-server` | 12.0.0 |
| **Error tracking** | `@sentry/node`, `@sentry/react` (on only when a DSN is set) | 11.27.0 |
| **CI** | GitHub Actions | |
| **Hosting** | Render (one web service, from `render.yaml`) | |
| **Runtime** | Node.js | 20.19 or newer |

React stays on 18.3.1 on purpose. That is why routing uses `react-router` 7 (imported from `"react-router"`) and the 3D scenes use raw three.js: the current React wrappers for three.js need React 19.

## Project structure

```text
HireNGO/
├── package.json                    root scripts: dev, seed, test, lint, build
├── render.yaml                     Render Blueprint for the demo: one service for the app and the API
├── .github/workflows/ci.yml        lint, tests and build on every push and pull request
├── client/                         React app (Vite)
│   ├── index.html                  meta tags, favicon, no-flash theme script
│   ├── vite.config.js              React and Tailwind plugins, /api dev proxy
│   ├── vitest.config.js            unit tests (files named *.test.js next to the code)
│   ├── public/logos/               partner NGO logos (placeholders)
│   └── src/
│       ├── main.jsx                entry point
│       ├── App.jsx                 routes; every page but Home is lazy-loaded, and so is the signed-in shell
│       ├── index.css               design tokens (@theme), keyframes, base styles
│       ├── components/
│       │   ├── about/              About page parts: swatches, timeline, advisors
│       │   ├── account/            sign-up, Google sign-in, the account type choice, "Check your email", email confirmation and password reset parts
│       │   ├── app/                signed-in shell: top bar, side rail, phone tab bar and sheet, account menu, guards
│       │   ├── brand/              woven-H logo
│       │   ├── dev/                parts of the development-only form kit page
│       │   ├── forms/              form kit: fields, choice cards, file chooser, error summary, buttons
│       │   ├── home/               hero, loom, partner ribbon, impact, journey
│       │   ├── icons/              hand-drawn LinkedIn icon
│       │   ├── jobs/               job cards, search, the filter sidebar (cause chips, city, type, work mode), sorting, pages, the apply panel with its share buttons, the NGO panel
│       │   ├── layout/             layout, navbar and its account button, footer, cursor, loader, announcer
│       │   ├── legal/              legal page, contents thread, reading progress
│       │   ├── ngoOnboarding/      NGO onboarding: the three steps, the logo and document uploads, the review status
│       │   ├── ngos/               NGO directory and profiles: the NGO card and its skeleton, cause and state filters, the checks HireNGO made, the open roles
│       │   ├── onboarding/         talent onboarding: the progress thread, the four steps and their buttons
│       │   ├── org/                NGO home: the organization card with its logo and verification status
│       │   ├── orgProfile/         NGO profile editor: a card for each part, impact figures, states, social links and the live preview
│       │   ├── settings/           account settings: the details, password and devices cards, the device rows and the "done" line
│       │   ├── talent/             talent home: the profile card with its loom and next step, "Roles for you"
│       │   ├── talentProfile/      talent profile editor: a card for each part, roles and courses as lists, languages, links, the CV and the preview NGOs see
│       │   ├── team/               NGO team: the members and their actions, the invite form, the invites waiting and an invite's details
│       │   ├── thread/             reusable thread motifs
│       │   ├── transitions/        thread curtain and the links that trigger it
│       │   └── ui/                 buttons, newsletter form, counters, social links
│       ├── data/                   all copy, numbers, links and lists
│       │   └── legal/              Terms and Privacy text
│       ├── hooks/                  reduced motion, media queries, page meta, scrolling, API loading, pop-over panels
│       ├── lib/                    motion variants, colour helpers, API client, job filters and formatting, sign-in and sign-up checks, the talent profile and its checks, the talent profile editor's sections and preview, the talent home's next step and wording, the NGO's organization and its checks, the NGO profile editor's sections and preview, the team's actions and an invite's steps, the NGO directory's filters and an NGO's facts, account settings' checks and calls, error tracking, with their tests
│       ├── pages/                  Home, Jobs, JobDetail, Ngos, NgoProfile, About, Terms, Privacy, Login, Signup, VerifyEmail, ForgotPassword, ResetPassword, Welcome, TalentOnboarding, NgoOnboarding, Invite, NotFound
│       │   ├── app/                the talent and NGO homes, the NGO profile editor, the team page, account settings, a placeholder for each page still to build, and the areas' 404
│       │   └── dev/                the form kit page (development only)
│       ├── session/                SessionProvider, useSession and useSignOut: who is signed in
│       ├── theme/                  ThemeProvider, useTheme
│       └── three/                  WebGL stage helper and the two 3D scenes
├── server/                         Express API
│   ├── .env.example                placeholder settings (copy to .env)
│   ├── vitest.config.js            API tests against an in-memory MongoDB
│   ├── tests/                      API, error-handling, sign-in, sign-in limits, sign-up, email, profile, organization, team, NGO directory, account settings, file storage and origin-check tests, test database and TOTP helpers
│   └── src/
│       ├── instrument.js           loaded first: reads .env and turns on error tracking
│       ├── server.js               entry point: connects to MongoDB, starts listening; in production also serves the React build
│       ├── app.js                  Express app: logging, security headers, CORS, rate limit, sign-in, /api router, errors
│       ├── auth/                   sign-in setup (Better Auth) and the content of its emails
│       ├── config/                 MongoDB connection, logger, site address, content security policy, error tracking
│       ├── constants/              allowed causes, job types, work modes, sorts, paging, account types, profile, organization and file limits, Indian states and the Terms and Privacy versions
│       ├── controllers/            route handlers
│       ├── emails/                 the woven layout every email uses (HTML and plain text) and the preview script
│       ├── middleware/             request ids and logs, rate limit, origin check, validation, operator-key guard, sign-in and account-type checks, organization membership, file uploads, the React build, 404, errors
│       ├── models/                 Mongoose models: Opportunity, TalentProfile, Organization, Membership, Invite, File, SignInFailure
│       ├── routes/                 /api router, /api/v1 router and route modules
│       ├── rules/                  business rules with unit tests: the profile completeness score and its checklist
│       ├── seed/                   sample NGOs and their roles, demo accounts, the loader and the seed script
│       ├── services/               email sending (an outbox in tests, the log in development, Brevo when it is set up) the open-roles query the listing and "Roles for you" share, keeping each role's listing and NGO name in step with its organization, the public NGO profiles (who is listed, their open roles and logo links), the wrong-password count that locks sign-in for an email address, and file storage (memory, or an S3-compatible bucket) with its records
│       ├── utils/                  HTTP errors, validation errors, slugs, file types and names, device names from browsers
│       └── validation/             Zod schemas for requests
└── docs/                           product plan, MVP spec, decision records and images for this README
```

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) **20.19 or newer** (Vite 8 and Mongoose 9 need it)
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (the free tier is enough), with a database user and your IP address on its access list

### 1. Clone the repository

```bash
git clone https://github.com/SafdarAliRajpura/HireNGO.git
cd HireNGO
```

### 2. Set up the server

```bash
cd server
npm install
cp .env.example .env
```

Open `server/.env` and put your Atlas connection string in `MONGODB_URI`. The file is git-ignored, so it stays on your machine.

| Variable | Description | Default |
| :-- | :-- | :-- |
| `PORT` | Port the API listens on | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |
| `MONGODB_URI` | MongoDB Atlas connection string | **required** |
| `CLIENT_URL` | The site's address: the only origin allowed to call the API, and the base of links in emails. On Render it defaults to the service's own address. **Required in production** elsewhere | `http://localhost:5173` |
| `LOG_LEVEL` | `debug`, `info`, `warn`, `error` or `silent` | `info` |
| `TRUST_PROXY` | How many proxies sit in front of the API when hosted (for example `1` on Render), so rate limits see the visitor's address | `0` |
| `BETTER_AUTH_SECRET` | Signs sessions and email links. At least 32 random characters. **Required in production**; in development a random one is made at each start, which signs everyone out | none |
| `BETTER_AUTH_URL` | The API's public address, when it differs from `CLIENT_URL` | `CLIENT_URL` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Turn on "Continue with Google" on the sign-up and log-in pages: an OAuth client from Google Cloud whose redirect URI is the site's address plus `/api/v1/auth/callback/google` (see [Deploy the demo](#deploy-the-demo)). Leave empty to keep the button hidden | none |
| `SENTRY_DSN` | Error tracking: the DSN of a Sentry Node.js project. Leave empty to keep it off | none |
| `BREVO_API_KEY` | Sends email through [Brevo](https://www.brevo.com), together with `EMAIL_FROM`. Without both, development prints each email to the API log and production sends none | none |
| `EMAIL_FROM` | The sender address for emails, added and verified in Brevo | none |
| `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` | File storage for NGO logos and verification documents: a private [Backblaze B2](https://www.backblaze.com/cloud-storage) bucket, or any S3-compatible one ([decision 0004](docs/decisions/0004-file-storage.md)). Without all five, development keeps files in memory until the API restarts and production refuses uploads | none |
| `DEMO_PASSWORD` | Password for the demo accounts that `npm run seed` creates, 10 to 128 characters. Leave empty to skip them | none |

To make a secret for `BETTER_AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> [!TIP]
> If your database password contains special characters such as `@`, `#` or `/`, URL-encode them in `MONGODB_URI` (for example `@` becomes `%40`).

### 3. Set up the client

```bash
cd ../client
npm install
```

The client needs no environment file. During development, Vite passes every `/api` request on to `http://localhost:5000`.

### 4. Add sample data

From the repository root, load 12 fictional NGOs and 24 open roles into your database:

```bash
npm run seed
```

It replaces whatever is in the `ngos` and `jobs` collections, and lists the same 12 NGOs in the NGO directory (`/ngos`) as verified organizations, replacing the ones an earlier seed listed. Organizations that people made are left alone, and a sample NGO whose address one of them already uses is skipped. Run it again any time to reset the sample roles; their posting and closing dates are counted from the day you run it, so they stay current.

When `DEMO_PASSWORD` is set in `server/.env`, the seed also creates three demo accounts, already confirmed, that log in with that password at **http://localhost:5173/login**:

| Email | Account | Lands on |
| :-- | :-- | :-- |
| `talent@hirengo.example` | Job seeker or volunteer (Asha Rao) | `/app` |
| `ngo-owner@hirengo.example` | NGO owner (Meera Iyer) | `/org` |
| `moderator@hirengo.example` | HireNGO moderator (Kabir Shah) | `/admin` |

Seeding again replaces these three accounts and signs them out everywhere. No other account is touched.

### 5. Run it

From the repository root, start the API and the app in two terminals:

```bash
# Terminal 1: API on http://localhost:5000
npm run dev:server
```

```bash
# Terminal 2: app on http://localhost:5173
npm run dev:client
```

Open **http://localhost:5173** and **http://localhost:5173/jobs** for the listing. The API's health check is at **http://localhost:5000/api/health**.

To try sign-up, open **http://localhost:5173/signup**. Unless Brevo is set up, the confirmation email is printed in the API terminal: open its link to confirm the address and sign in. Password reset emails appear there too. To see how the emails look, run `npm run email:preview` and open the files it lists in a browser.

### 6. Run the checks

From the repository root:

```bash
npm run lint
npm test
npm run build
```

The server tests start their own MongoDB in memory and never read `server/.env`, so they cannot touch your Atlas data. The first run downloads the MongoDB binary (about 80 MB) once. GitHub Actions runs the same checks on every push and pull request.

## Deploy the demo

The demo is live at **https://hirengo.onrender.com**. It runs as one free web service on [Render](https://render.com), which builds the React app and serves it from the same address as the API, so the session cookie stays first-party and there is one thing to deploy. [`render.yaml`](render.yaml) describes the service, and [decision 0002](docs/decisions/0002-demo-hosting.md) explains the choices.

You need a Render account (sign in with GitHub), your Atlas cluster, a [Brevo](https://www.brevo.com) account for the sign-up and password emails, a [Backblaze](https://www.backblaze.com/cloud-storage) account for NGO logos and documents and, optionally, a [Google Cloud](https://console.cloud.google.com) project for "Continue with Google" and a [Sentry](https://sentry.io) account for error tracking. All of them have free plans.

### 1. Prepare the database

1. **Give the demo its own database user.** In Atlas, open **Database Users → Add New Database User**. Name it `hirengo-demo`, choose **Autogenerate Secure Password**, and under **Specific Privileges** give it only `readWrite` on the database `hirengo-demo`. If its password ever leaks, nothing else on the cluster is exposed.
2. **Build the demo connection string.** Start from the one in `server/.env`, then change three parts: the username to `hirengo-demo`, the password to the new one, and the database name (between `.mongodb.net/` and `?`) to `hirengo-demo`. Keep it out of `server/.env`, so local experiments never touch the demo.
3. **Let Render reach Atlas.** In Atlas, open **IP Access List → Add IP Address** and enter `0.0.0.0/0`, because the free plan has no fixed address. The database users' long, random passwords are then what protect the data.
4. **Load the sample roles and demo accounts** from your machine. Choose a demo password of 10 or more characters; the three demo accounts log in with it. In one PowerShell window at the repository root, run these one at a time:

   ```text
   $env:MONGODB_URI = '<demo connection string>'
   $env:DEMO_PASSWORD = '<demo password>'
   ```

   ```powershell
   $env:MONGODB_URI.Contains('/hirengo-demo?')
   ```

   ```powershell
   npm run seed
   ```

   ```powershell
   Remove-Item Env:MONGODB_URI, Env:DEMO_PASSWORD
   ```

   Single quotes keep a `$` in a password as typed. The check must print `True` before you seed. Values set in the terminal win over `server/.env`, so the seed touches the demo database only. It should end with `Seeded 12 NGOs with 24 roles.` and `Created 3 demo accounts: ...`; "bad auth" means the username or password in the connection string is wrong.

   In bash: `MONGODB_URI='<demo connection string>' DEMO_PASSWORD='<demo password>' npm run seed`.

### 2. Create two Sentry projects (optional)

Create an **Express** project named `hirengo-server` and a **React** project named `hirengo-web`, and copy each one's DSN: the `dsn:` address in Sentry's setup code, or **Settings → Projects → (project) → Client Keys (DSN)**. Skip Sentry's install steps; the code is already here. Without the DSNs the demo runs the same, with error tracking off.

### 3. Set up email with Brevo

Render's free plan blocks SMTP, so the server sends email through Brevo's HTTPS API ([decision 0003](docs/decisions/0003-email-provider.md)). In Brevo:

1. Sign up for the free plan (300 emails a day).
2. Under **Senders, Domains & Dedicated IPs → Senders**, add the address the emails should come from, and confirm it with the code Brevo sends to it.
3. Under **SMTP & API → API Keys**, generate a key and copy it. Brevo shows it only once.
4. Under **Security → Authorized IPs**, make sure unknown IP addresses are not blocked. Render's addresses change, and Brevo would refuse the demo's emails.

Without a domain of your own, emails for a free address such as Gmail go out from one of Brevo's addresses on its behalf, so they may land in spam. A domain with SPF, DKIM and DMARC fixes that before going live.

### 4. Set up file storage with Backblaze B2

NGO logos and verification documents live in a private Backblaze B2 bucket, reached through its S3-compatible API ([decision 0004](docs/decisions/0004-file-storage.md)). The free plan holds 10 GB and needs no card. In Backblaze:

1. Sign up for **B2 Cloud Storage** and pick the region your data should live in.
2. Under **Buckets → Create a Bucket**, name it (bucket names are unique across Backblaze, for example `hirengo-demo-files-<something of yours>`) and set **Files in Bucket are** to **Private**.
3. Copy the bucket's **Endpoint**, such as `s3.eu-central-003.backblazeb2.com`. `STORAGE_ENDPOINT` is that address with `https://` in front, and `STORAGE_REGION` is the part between `s3.` and `.backblazeb2.com` (here `eu-central-003`).
4. Under **Application Keys → Add a New Application Key**, name it `hirengo-demo`, allow access to **the new bucket only**, with **Read and Write** access. Copy the **keyID** and the **applicationKey**: Backblaze shows the second one only once.

The bucket needs no CORS rules: uploads go through the API, and the browser only follows the five-minute links the API signs. Keep the key out of chats and commits; if it leaks, delete it in Backblaze and make a new one.

### 5. Turn on Google sign-in (optional)

Without these two values the Google button stays hidden and everything else works. In the [Google Cloud console](https://console.cloud.google.com):

1. Create a project, for example `HireNGO demo`.
2. Open **Google Auth Platform** (in older layouts, **APIs & Services → OAuth consent screen**). Give the app the name HireNGO and a support email, and choose the **External** audience. While the app is in **Testing**, only the test users you add can sign in with Google; publish it when anyone should.
3. Under **Clients** (or **Credentials → Create credentials → OAuth client ID**), make a **Web application** client:
   - **Authorized JavaScript origins:** `https://<your-service>.onrender.com` and, for development, `http://localhost:5173`
   - **Authorized redirect URIs:** `https://<your-service>.onrender.com/api/v1/auth/callback/google` and `http://localhost:5173/api/v1/auth/callback/google`
4. Copy the **Client ID** and the **Client secret**. Put them in `server/.env` for development, and on Render in the next step. Keep the secret out of chats and commits.

Someone who signs up with Google has no account type yet, so they land on `/welcome`, which asks whether they are looking for work or represent an NGO, with the 18+ and Terms boxes, and then opens that onboarding. Signing in with Google to an existing account with the same email links the two.

### 6. Create the service

1. In the Render dashboard, choose **New → Blueprint** and connect this repository. Render reads `render.yaml`.
2. Fill in the values it asks for:

   | Variable | Value |
   | :-- | :-- |
   | `MONGODB_URI` | The demo connection string from step 1 |
   | `SENTRY_DSN` | The Node.js project's DSN, or empty |
   | `VITE_SENTRY_DSN` | The React project's DSN, or empty. It is built into the app, so changing it needs a new deploy |
   | `BREVO_API_KEY` | The key from step 3. Without it the demo sends no email |
   | `EMAIL_FROM` | The sender address you confirmed in step 3 |
   | `STORAGE_ENDPOINT` | `https://` and the bucket's endpoint, from step 4 |
   | `STORAGE_REGION` | The region in that endpoint, such as `eu-central-003` |
   | `STORAGE_BUCKET` | The bucket's name |
   | `STORAGE_ACCESS_KEY_ID` | The application key's keyID |
   | `STORAGE_SECRET_ACCESS_KEY` | The application key's applicationKey. Without the five storage values, NGOs cannot upload a logo or documents |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | The OAuth client from step 5, or empty to keep Google off |

   Render makes `BETTER_AUTH_SECRET` itself, sets `NODE_ENV` and `PORT`, and the app takes its address from Render, so `CLIENT_URL` is only needed for a custom domain. If the service already exists, add new values on its **Environment** page instead; saving them deploys again.
3. Deploy. The build installs both apps, builds the client and starts `node server/src/server.js`. Render switches traffic over only when **/api/health** answers.

### 7. Check it

- `https://<your-service>.onrender.com/api/health` shows `"db":"connected"`.
- Log in at `/login` with a demo account and the demo password.
- The service's log says `Email: sent through Brevo` when it starts. Sign up at `/signup` with your own address: the email arrives within a minute or two (look in spam too), and its link signs you in.
- The log also says `Files: stored in the STORAGE_BUCKET bucket`. Sign up as an NGO, add a logo during onboarding, and it shows on `/org`; the file appears in the bucket under `logo/`.
- With Google set up, `/signup` and `/login` show the Google button. A new Google account lands on `/welcome` to choose job seeker or NGO.
- Errors appear under **Issues** in Sentry, tagged with the commit and the request id that the API's log line and error reply carry.

### How the demo behaves

- **Deploys:** every push to `master` deploys once the GitHub checks pass.
- **Connections:** the API keeps each connection from Render's proxy open for two minutes (Node's default is five seconds), so the proxy never sends a request down one the API is closing, which visitors would see as a 502. When a deploy stops the old instance, requests still running get up to ten seconds to finish.
- **Free plan:** the service sleeps after 15 minutes without visits, so the first visit after a quiet spell takes up to a minute. Free services share 750 hours a month.
- **Security headers:** a strict Content-Security-Policy (scripts only from the site, the inline theme script allowed by its hash), HSTS, and Secure, httpOnly, SameSite=Lax session cookies over HTTPS.
- **Email:** sign-up confirmations, password resets and "your password was changed" notices go out through Brevo's free plan, up to 300 a day. Until HireNGO has a domain they come from Brevo on behalf of the sender address, so they may land in spam. The demo accounts are already confirmed.
- **Files:** logos and documents are private in the bucket. The app shows them through links that last five minutes, and a replaced or removed file is deleted from the bucket.

### Try a production build locally

Production refuses to start without `BETTER_AUTH_SECRET`, so set one in `server/.env` first, and stop the development API so port 5000 is free. From the repository root:

```powershell
npm run build; cd server; $env:NODE_ENV = "production"; $env:CLIENT_URL = "http://localhost:5000"; npm start
```

```bash
npm run build && cd server && NODE_ENV=production CLIENT_URL=http://localhost:5000 npm start
```

Then open **http://localhost:5000**: the API serves the built app with the production headers. It reads the rest of `server/.env`, so it uses the same database as development. In PowerShell, close the terminal afterwards so `NODE_ENV` does not stay set.

## Scripts

| Where | Command | What it does |
| :-- | :-- | :-- |
| root | `npm run dev:client` | Start the client dev server (`npm --prefix client run dev`) |
| root | `npm run dev:server` | Start the API with auto-restart (`npm --prefix server run dev`) |
| root | `npm run seed` | Load the sample NGOs and their roles, and the demo accounts (`npm --prefix server run seed`) |
| root | `npm run email:preview` | Write every email, with sample details, to HTML files to open in a browser (`npm --prefix server run email:preview`) |
| root | `npm test` | Run the server tests, then the client tests |
| root | `npm run lint` | Lint the server, then the client |
| root | `npm run build` | Build the client |
| `client/` | `npm run dev` | Start the Vite dev server with hot reload |
| `client/` | `npm run build` | Build for production into `client/dist` |
| `client/` | `npm run preview` | Serve the production build locally |
| `client/` | `npm run lint` | Lint the code with oxlint |
| `client/` | `npm test` | Run the unit tests once (`npm run test:watch` keeps them running) |
| `server/` | `npm run dev` | Start the API and restart it on changes (nodemon) |
| `server/` | `npm start` | Start the API with Node |
| `server/` | `npm run seed` | Replace the sample NGOs (as verified organizations) and their roles, and the demo accounts when `DEMO_PASSWORD` is set. Real organizations and their roles are left alone, and the old `ngos` and `jobs` collections are dropped |
| `server/` | `npm run email:preview` | Write every email to HTML and text files in the system's temp folder, and print where |
| `server/` | `npm test` | Run the API tests against an in-memory MongoDB (`npm run test:watch` keeps them running) |
| `server/` | `npm run lint` | Lint the code and tests with oxlint |

## Routes

### Client

| Path | Page |
| :-- | :-- |
| `/` | Home: hero, partner ribbon, impact metrics, How it works |
| `/#search`, `/#partners`, `/#how-it-works` | Sections of the home page, used by the navbar, footer and buttons |
| `/jobs` | Jobs and volunteering: search, filter by cause, state, city, type, commitment and work mode, sort (newest first, or closing soon) and page through open roles. The filters sit in a sidebar beside the results; on phones and tablets a "Filters" button, showing how many are on, opens them above the results. Once a state is picked, the city filter offers only its cities. Filters live in the URL, e.g. `/jobs?q=teacher&city=Pune&type=volunteer` or `/jobs?state=Maharashtra&commitment=part-time`; several causes repeat `category`, e.g. `/jobs?category=education&category=healthcare`. Each card has a bookmark that saves the role for job seekers and volunteers; visitors are sent to log in first and come back, and NGO and staff accounts see none |
| `/jobs/:slug` | One role: the full description, an "Apply now" panel (until applying on HireNGO arrives, "Apply now" shows how to apply by email: the role's apply address with a copy button, the subject, what to include, and links that start the email in Gmail, Outlook or the device's email app) with "Save role" for job seekers and volunteers (on a closed role only while it is saved, to unsave it) and buttons to share the role (copy link, WhatsApp, LinkedIn, X, email, and the device's own share sheet where the browser has one), the NGO (with "See their profile" when it is in the NGO directory) and more roles in the same cause. A closed role's page stays for 90 days after it closed, with a "This role has closed" notice under the title that says how and when it closed and leads to the similar open roles; after that the address shows the 404 page |
| `/ngos` | NGO directory: every verified NGO from A to Z, with search, filters for cause and state, and pages. Filters live in the URL, e.g. `/ngos?q=pune&category=education&state=Maharashtra`; the state filter also finds NGOs that work there |
| `/ngos/:slug` | One NGO's public profile: logo, mission, about, impact figures, causes, the states it works in, what HireNGO checked (with its badges), website and social pages, and its open roles. An NGO that is not verified, or is suspended or closed, gets a "This NGO is not listed" page |
| `/about` | About Us, "The Weave" |
| `/terms` | Terms of Service |
| `/privacy` | Privacy Policy |
| `/login` | Log in with email and password (or Google, when it is set up), with links to reset the password and to sign up. `?next=/app/...` returns to the page that asked for it. Google sends people back here with `?error=` when its sign-in did not finish, and the page says so |
| `/signup` | Create an account as a job seeker or volunteer, or as an NGO (`?as=ngo` picks NGO), then "Check your email" with a button to send the link again. "Sign up with Google" comes first when it is set up. `?email=` fills in the address, and `?next=` (from an invite) is where the confirmation link and the log-in link return |
| `/welcome` | Where Google sign-in returns. A new Google account says whether it is looking for work or represents an NGO, ticks the 18+ and Terms boxes, and goes on to that onboarding (or to `?next=`, when sign-in began from an invite); until then every signed-in page sends it here. An account that already has a type goes on to `?next=` or its home |
| `/verify-email` | Where the confirmation link lands: the person is signed in and goes on to onboarding: `/onboarding/talent` for job seekers and volunteers, `/onboarding/ngo` for NGOs, or back to `?next=` when sign-up began from an invite. An expired or broken link explains what happened and sends a new one |
| `/onboarding/talent` | Four short steps for a new job seeker or volunteer, with a marigold thread filling along the top: what they are looking for, causes, skills, and hours, work modes and place. Each step can be skipped; Continue saves, and Finish opens `/app`. `?step=causes` (or `intent`, `skills`, `availability`) opens that step first |
| `/onboarding/ngo` | Three steps for a new NGO. **Organization:** name, legal form, causes, description, website, logo, place and the contact details only staff see; Continue makes the organization with the person as its owner. **Verification:** NGO Darpan ID, registration number and documents (which upload as soon as they are chosen), then "Submit for review", or "Save for later". Once submitted the details are locked until the review ends; after a rejection the reviewer's reason shows above the form. **First role:** a look at posting roles, then `/org`; "Post a role" on the roles page opens the posting wizard. `?step=verification` opens that step first |
| `/forgot-password` | Ask for a password reset link |
| `/reset-password` | Choose a new password, from the link in the reset email |
| `/invite/:token` | A team invite: the organization, the role, who sent it and until when it works. Signed out, it offers to create an NGO account with the invited address or to log in, and both come back here; signed in with that address, "Join the team" adds the person and opens `/org`. A different address, another account type, or an invite that has expired, been withdrawn or been used says so |
| `/app/*` | Job seeker and volunteer workroom: home, applications, messages, profile, saved roles, settings. The home has the profile card (completeness and the next thing to add, which opens the part of the profile that sets it) and "Roles for you". The profile (`/app/profile`) is edited one card at a time beside a preview of what NGOs see when someone applies: name and headline, about, experience, education, skills and languages, what they are looking for, time and place, the CV and links. `?edit=cv` (or another card) opens that card straight away. Saved roles (`/app/saved`) shows the roles still open as cards, the latest saved first, and below them those that closed (with the date) or have no page right now (paused, or with HireNGO's team), each with Remove; the bookmark or Remove takes a role off the list at once. Settings is described below. The other pages are placeholders |
| `/org/*` | NGO workroom: overview, opportunities, messages, organization profile, verification, team, settings. The overview has the organization card (logo, name, place, causes and where verification stands, with a link to finish it). The organization profile (`/org/profile`) edits the public profile one card at a time beside a live preview of how job seekers will see it; recruiters can read it but not change it. Once the NGO is verified it links to the public profile at `/ngos/:slug`. Verification (`/org/verification`) shows where the review stands, with the reviewer's reason and note after a send-back, and lets owners and admins fix the details and send them again; once verified it lists the badges. Team (`/org/team`) lists the members with their roles: owners and admins invite people by email as Admin or Recruiter, send an invite again or withdraw it, change roles and remove members, and the owner hands over ownership or closes the organization for good after typing its name. Anyone but the owner can leave; recruiters only see the list. Opportunities (`/org/opportunities`) lists the NGO's roles with a filter for each status and its count (`?status=draft`, `?page=2`): any member can pause an open role, resume a paused one before its deadline, close an open or paused one (filled, or another reason), delete a draft, or duplicate a role into a new draft; closing and deleting ask first. "Post a role" (`/org/opportunities/new`) opens the posting wizard: Basics (paid or volunteer, title, cause, summary), Details (description, responsibilities, requirements, skills, benefits), Logistics (place, commitment and hours, openings, closing date, pay, whether a CV is needed and the apply email), up to five screening questions, and a Preview of the role's page. The draft is made once it has a title and saves as it is written; "Edit" opens a draft, open or paused role in the same wizard, where changes to a live role save with "Save changes". Publishing needs a verified organization (the Preview says why otherwise), and a role that passes the checks goes live on `/jobs` and the NGO's profile at once. A role the scam checks match goes to HireNGO's team instead, as does a change to a live role that adds a match: the roles page shows it as in review with a reminder of the rules, which the Preview also lists. A role sent back returns to the drafts with the reason, and the wizard shows the team's note above the form; a removed role shows the reason on the roles page and has no public page. Settings is described below. The other pages are placeholders |
| `/admin/*` | Staff workroom: dashboard, verifications, roles in review, reports, users, organizations, lists, audit log, settings. Accounts that are not staff are sent to their own home |
| `/admin/verifications` | The review queue in three tabs: waiting (oldest first, flagged once it has waited over two working days), verified and not approved. Each NGO shows its place, document count and anything the automatic checks noticed |
| `/admin/verifications/:id` | One NGO's review: registration details and documents, automatic checks, the organization, earlier decisions, and the decision itself. Moderators approve (choosing badges the NGO sent certificates for) or send back with a reason and a note; a verified NGO can have its verification revoked the same way. Support staff can read but not decide |
| `/admin/opportunities` | Roles the scam checks held back, in four tabs (`?queue=`): waiting (oldest first, flagged once it has waited over a working day), approved, sent back and removed. Each role shows its NGO, when it was held back or decided, whether it was a change to a live role, and the rules it matched |
| `/admin/opportunities/:id` | One role's review: what the checks found and where, the role with every match marked, its organization and author, its history, and the decision. Moderators approve (the role opens, or is paused again if it was paused when changed), send it back to the NGO's drafts, or remove it, the last two with a reason and a note; an open or paused role can be removed the same way. Support staff can read but not decide |
| `/app/settings`, `/org/settings`, `/admin/settings` | Account settings, the same in each area (and under Settings in the account menu): change the name, see the email address, change the password (the current one, a new one, and whether to sign out the other devices; an account made with Google gets a link by email to set one instead), see every device signed in with its browser and system and sign out any other one, and "Sign out everywhere", which asks first and ends this session too. Downloading or deleting your data is not built yet, so the page says to write in |
| `/dev/forms` | The form kit in every state. Development only; production builds leave it out |
| any other path | A "loose thread" 404 page |

Every page except Home is lazy-loaded. The three.js scenes load in chunks of their own once the browser is idle, so they never block the first paint.

### API

The API is versioned: everything lives under `/api/v1`, except the health check, which stays at `/api/health` for hosting probes. In development the base URL is `http://localhost:5000/api/v1` (or `/api/v1` from the client, through the proxy).

| Method | Endpoint | Description |
| :-- | :-- | :-- |
| `GET` | `/api/health` | Service and database status |
| `GET` | `/api/v1/opportunities` | Open roles, newest first, with search, filters and pages |
| `GET` | `/api/v1/opportunities/states` | `{ states }`: the states and union territories that have open roles, A to Z, for the listing's state filter |
| `GET` | `/api/v1/opportunities/cities` | `{ cities }`: the cities that have open roles, A to Z, for the listing's city filter; `?state=Maharashtra` gives one state's |
| `GET` | `/api/v1/opportunities/:slug` | One role with its NGO, plus up to three open roles in the same cause. A closed role shows, with `status: "closed"`, `closedAt` and `closedReason`, for 90 days after it closed |
| `GET` | `/api/v1/ngos` | Public. Verified, active NGOs by name, with search, filters and pages |
| `GET` | `/api/v1/ngos/:slug` | Public. One NGO's profile and its open roles, newest first. `404 NGO_NOT_FOUND` unless it is verified and active |
| `GET` | `/api/v1/ngos/:slug/logo` | Public. Redirects to a five-minute link to a listed NGO's logo, or `404` |
| `GET` | `/api/v1/me` | The signed-in account, or `401 UNAUTHENTICATED` |
| `PATCH` | `/api/v1/me` | `{ "name" }`: changes the account's name (spaces tidied, 1 to 80 characters) and returns `{ user }`. Nothing else about the account changes here |
| `GET` | `/api/v1/me/security` | `{ password, google, sessions }`: whether the account has a password and a linked Google account, and the devices signed in, this one first, each `{ id, browser, os, signedInAt, lastActiveAt, current }`. Session tokens never leave the server |
| `DELETE` | `/api/v1/me/sessions/:sessionId` | Signs out another of the account's devices and returns `{ sessions }`. `400 CURRENT_SESSION` for this device (sign out instead), `404 SESSION_NOT_FOUND` when it is gone or not the account's |
| `GET` | `/api/v1/session` | The signed-in account like `/me`, or `{ "user": null }` for a visitor. The navbar asks it on every page, so visitors get an answer rather than an error. Never cached |
| `GET` | `/api/v1/me/profile` | The signed-in job seeker's or volunteer's profile, with its completeness score and checklist (empty before the first save). NGO and staff accounts get `403 WRONG_ACCOUNT_TYPE` |
| `PUT` | `/api/v1/me/profile` | Saves onboarding's fields as a whole and returns the profile. `onboarded: true` records that onboarding is finished |
| `PATCH` | `/api/v1/me/profile` | Changes the fields sent, as the profile editor's cards do, including the account's `name` |
| `PUT`, `DELETE` | `/api/v1/me/profile/cv` | Replaces or removes the CV: a PDF of up to 5 MB |
| `GET` | `/api/v1/me/saved` | Job seekers and volunteers. Every saved role, the latest saved first: `{ items, total, limit }`. Each item has `state` (`open`, `closed` or `unavailable`) and `savedAt`; an open or closed role comes as a card, an unavailable one (paused, in review, removed, or its NGO suspended) with only its title and NGO name |
| `GET` | `/api/v1/me/saved/ids` | Job seekers and volunteers. `{ ids, total, limit }`: the saved roles' ids, which the save buttons read once |
| `PUT` | `/api/v1/me/saved/:opportunityId` | Job seekers and volunteers. Saves an open role and is safe to repeat; a role that is not open gets `404`, and a list of 200 `409 SAVED_LIMIT`. Returns `{ saved: true, id, total }` |
| `DELETE` | `/api/v1/me/saved/:opportunityId` | Job seekers and volunteers. Unsaves a role, safe to repeat. Returns `{ saved: false, id, total }` |
| `GET` | `/api/v1/me/recommendations` | Up to six open roles for the job seeker's or volunteer's causes and type, newest first, for "Roles for you". NGO and staff accounts get `403 WRONG_ACCOUNT_TYPE` |
| `GET` | `/api/v1/sign-in-options` | `{ "google": true }` when "Continue with Google" is set up, so the pages show the button only then |
| `POST` | `/api/v1/me/account-type` | For an account made with Google: sets `accountType` (`talent` or `ngo`) once, with `ageConfirmed: true` and `acceptedTerms: true`, storing the consents as sign-up does. `409 ACCOUNT_TYPE_SET` once it has one |
| `GET` | `/api/v1/me/organization` | The NGO account's organization and the person's role in it (`owner`, `admin` or `recruiter`), or `{ "organization": null, "role": null }` before onboarding has made one. Talent and staff accounts get `403 WRONG_ACCOUNT_TYPE` |
| `POST` | `/api/v1/orgs` | Makes the organization, with the person as its owner and verification `unsubmitted`. `409 ALREADY_IN_ORGANIZATION` when they already belong to one |
| `GET` | `/api/v1/orgs/:orgId` | The organization, for its members. Anyone else gets `404` |
| `PATCH` | `/api/v1/orgs/:orgId` | Changes the profile fields sent (owners and admins), as the profile editor's cards do |
| `PUT`, `DELETE` | `/api/v1/orgs/:orgId/logo` | Replaces or removes the logo: a PNG, JPG or WebP of up to 1 MB |
| `PUT` | `/api/v1/orgs/:orgId/verification` | Saves the Darpan ID and registration number as a draft |
| `POST` | `/api/v1/orgs/:orgId/verification/documents?kind=` | Adds a document: `kind` is `registration`, `12a`, `12ab`, `80g`, `csr1`, `fcra` or `other`; a PDF, JPG or PNG of up to 10 MB, at most eight |
| `DELETE` | `/api/v1/orgs/:orgId/verification/documents/:fileId` | Removes a document |
| `POST` | `/api/v1/orgs/:orgId/verification/submit` | Sends the details for review (status `pending`). Needs the Darpan ID, the registration number and the registration certificate |
| `GET` | `/api/v1/orgs/:orgId/members` | The team, for its members: `{ members, role }`, each member with `userId`, `name`, `email`, `role`, `joinedAt` and `you`. Anyone else gets `404` |
| `PATCH` | `/api/v1/orgs/:orgId/members/:userId` | Owners and admins. `{ "role": "admin" }` or `"recruiter"`. The owner's role changes only by handing over ownership |
| `DELETE` | `/api/v1/orgs/:orgId/members/:userId` | Owners and admins remove a member; any member but the owner removes themself to leave |
| `POST` | `/api/v1/orgs/:orgId/transfer` | The owner. `{ "userId" }`: that member becomes the owner, and the old owner an admin |
| `POST` | `/api/v1/orgs/:orgId/close` | The owner. `{ "name" }`, the organization's name as shown (any case): closes it for good and returns `{ "closed": true }`. Everyone leaves the team, the invites waiting are withdrawn, and the NGO leaves the directory and the review queue |
| `GET` | `/api/v1/orgs/:orgId/invites` | Owners and admins. The invites not yet accepted or withdrawn, newest first, each `pending` or `expired` |
| `POST` | `/api/v1/orgs/:orgId/invites` | Owners and admins. `{ "email", "role" }`: emails an invite as `admin` or `recruiter` that works for seven days |
| `POST` | `/api/v1/orgs/:orgId/invites/:inviteId/resend` | Owners and admins. Sends the invite again with a new link and seven more days; the old link stops working |
| `DELETE` | `/api/v1/orgs/:orgId/invites/:inviteId` | Owners and admins. Withdraws the invite |
| `GET` | `/api/v1/orgs/:orgId/opportunities` | The organization's roles, for its members: `?status=` (`draft`, `in_review`, `open`, `paused` or `closed`) and `?page=`, 20 to a page, the latest change first. Returns `{ items, counts, total, page, pages }`; `counts` has each status and `all`. A role sent back or removed carries `review` with the reason and note. Anyone else gets `404` |
| `POST` | `/api/v1/orgs/:orgId/opportunities` | Any member. Creates a draft. Only `title` is needed; every other field is optional and checked only for its shape and length. `201` |
| `GET` | `/api/v1/orgs/:orgId/opportunities/:id` | Any member. One role with every field the wizard edits, its closing date as a day in India time |
| `PATCH` | `/api/v1/orgs/:orgId/opportunities/:id` | Any member. Changes the fields sent. A draft saves as it is; an open or paused role must still pass the publish checks and keeps its address. If the change adds something the scam checks match, the role leaves search and goes to review (`in_review`). A role in review or closed gets `409 INVALID_TRANSITION` |
| `POST` | `/api/v1/orgs/:orgId/opportunities/:id/publish` | Any member. Publishes a draft: `403 ORG_NOT_VERIFIED` until the organization is verified, `400 VALIDATION_FAILED` with a message for each field that is missing or wrong, and otherwise the role opens at once with an address made from its title. A role the scam checks match goes to review instead (`in_review`). A role that was live before keeps its address |
| `POST` | `/api/v1/orgs/:orgId/opportunities/:id/pause` | Any member. An open role leaves search |
| `POST` | `/api/v1/orgs/:orgId/opportunities/:id/resume` | Any member. A paused role opens again, unless its deadline has passed |
| `POST` | `/api/v1/orgs/:orgId/opportunities/:id/close` | Any member. `{ "reason": "filled" }` or `"ngo"`: an open or paused role closes for good, and its page says so |
| `POST` | `/api/v1/orgs/:orgId/opportunities/:id/duplicate` | Any member. A new draft with the role's content and a new address; it keeps the deadline while that is ahead, or closes 30 days from now. `201` |
| `DELETE` | `/api/v1/orgs/:orgId/opportunities/:id` | Any member. Deletes a draft; other roles are closed instead |
| `GET` | `/api/v1/invites/:token` | Public. The invite's organization (name, place, causes), role, address, sender, end date and `status`: `pending`, `accepted` or `expired` |
| `POST` | `/api/v1/invites/:token/accept` | Signed in with a confirmed email address, which must be the invited one. Joins the organization with the invited role |
| `GET` | `/api/v1/files/:fileId/link` | `{ "url", "expiresAt" }`: a link to the file that lasts five minutes, for members of its organization, for HireNGO staff when it is a logo or verification document, or, for a CV, its owner |
| `GET` | `/api/v1/files/:fileId/open` | Redirects to that link, so a plain `<a>` or `<img>` can open the file |
| `GET` | `/api/v1/admin/verifications?status=&page=` | Staff only. The review queue: `status` is `pending` (the default, oldest first), `verified` or `rejected` (latest decision first), 20 a page, with the size of each queue in `counts` |
| `GET` | `/api/v1/admin/verifications/:orgId` | Staff only. One NGO's review: the organization, its owner, the verification, the automatic checks, earlier decisions from the audit log, and `canDecide` |
| `POST` | `/api/v1/admin/verifications/:orgId/approve` | Moderators. `{ "badges": ["12a", "80g"] }`: verifies a waiting NGO with the badges chosen. Each badge needs its certificate among the documents |
| `POST` | `/api/v1/admin/verifications/:orgId/reject` | Moderators. `{ "reason", "note" }`: sends a waiting NGO back. `reason` is `unreadable`, `mismatch`, `not_registered` or `other`; the note (up to 1,000 characters) tells the NGO what to fix |
| `POST` | `/api/v1/admin/verifications/:orgId/revoke` | Moderators. `{ "reason", "note" }`: withdraws a verified NGO's verification and its badges |
| `GET` | `/api/v1/admin/opportunities?queue=&page=` | Staff only. Roles in review: `queue` is `waiting` (the default, oldest first), `approved`, `rejected` or `removed` (latest decision first), 20 a page, with the size of each queue in `counts` |
| `GET` | `/api/v1/admin/opportunities/:id` | Staff only. One role's review: every field, what the checks found and in which field, the organization, the author, its history from the audit log, and `canDecide` |
| `POST` | `/api/v1/admin/opportunities/:id/approve` | Moderators. A role in review opens (or is paused again if it was paused when changed), and is listed while its NGO is verified and active |
| `POST` | `/api/v1/admin/opportunities/:id/reject` | Moderators. `{ "reason", "note" }`: sends a role in review back to the NGO's drafts. `reason` is `fee`, `contact`, `pay`, `unclear` or `other`; the note (up to 1,000 characters) says what to change |
| `POST` | `/api/v1/admin/opportunities/:id/remove` | Moderators. `{ "reason", "note" }`: closes a role in review, open or paused for good, and its page comes down |
| Any | `/api/v1/auth/*` | Sign-up, email confirmation, sign-in and out, password reset, two-factor and Google, served by Better Auth. Settings uses its `POST /change-password` (at most 10 tries in 15 minutes; it emails the person, as a reset does) and `POST /revoke-sessions` (sign out everywhere) |

```json
{
  "status": "ok",
  "db": "connected",
  "uptime": 12.34
}
```

`GET /api/v1/opportunities` takes these query parameters, all optional. It lists only open roles of verified, active NGOs whose closing date has not passed. (Roles were jobs until Phase 2; `/api/v1/jobs` is gone, and the pages stay at `/jobs`.)

| Parameter | Values | Default |
| :-- | :-- | :-- |
| `q` | Search words. Each word must match the start of a word in the title, summary, skills, cause, type, work mode, commitment, city, state or NGO name, so `teacher pune` finds teaching roles in Pune | none |
| `category` | `education`, `healthcare`, `environment`, `women-empowerment`, `child-welfare`, `disaster-relief`, `animal-welfare`, `rural-development`. Repeat it for several causes: `category=education&category=healthcare` | all causes |
| `state` | One state or union territory, written as in the list of states: `state=Tamil%20Nadu`. Remote roles with no place are left out | any state |
| `city` | One city, the whole name in any case: `city=pune` finds roles in Pune. Up to 60 characters | any city |
| `type` | `job` (paid) or `volunteer` | both |
| `commitment` | `full-time`, `part-time`, `contract`, `internship` or `flexible` | any |
| `mode` | `on-site`, `hybrid` or `remote` | any |
| `sort` | `newest`, or `closing` for the nearest closing date first | `newest` |
| `page` | 1 to 1000 | `1` |
| `limit` | 1 to 48 | `12` |

```json
{
  "items": [{ "title": "Mathematics Teaching Fellow", "slug": "mathematics-teaching-fellow-vidya-deep", "organization": { "name": "Vidya Deep Collective", "verified": true }, "publishedAt": "2026-12-20T10:00:00.000Z", "...": "..." }],
  "total": 24,
  "page": 1,
  "pages": 2,
  "limit": 12
}
```

An unknown parameter or value returns `400 VALIDATION_FAILED`, with a message for each field; an unknown cause lists the allowed ones. `GET /api/v1/opportunities/:slug` returns `{ "opportunity": { ... }, "related": [ ... ] }`, or `404 NOT_FOUND` when there is no such role. It shows a role while it is listed and, once published, after it closes; drafts, roles in review and roles of a suspended NGO answer `404`. The role carries `applyEmail`, where "Apply now" sends people until applying on HireNGO arrives; the NGO's own contact details never leave the server. Its `organization.profile` is `true` when the NGO has a public profile at `/ngos/:slug`.

`GET /api/v1/ngos` lists the NGOs whose verification is approved and that are neither suspended nor closed, by name. Its query parameters are all optional.

| Parameter | Values | Default |
| :-- | :-- | :-- |
| `q` | Search words. Each word must match the start of a word in the name, mission, description, city or state, so `forest bengaluru` finds an environment NGO in Bengaluru | none |
| `category` | A cause id, as for jobs. Repeat it for several causes; an NGO matches when it works on any of them | all causes |
| `state` | A state or union territory of India, e.g. `Odisha`. Matches the state the NGO is based in or any state it works in | anywhere |
| `page` | 1 to 1000 | `1` |
| `limit` | 1 to 48 | `12` |

Each NGO has `slug`, `name`, `city`, `state`, `causes`, `mission`, `description`, `badges`, `logoUrl` and `openRoles`, in the same `{ items, total, page, pages, limit }` shape as the jobs listing. `GET /api/v1/ngos/:slug` returns `{ "ngo": { ... }, "roles": [ ... ] }`: the profile adds `legalType`, `foundedYear`, `impact`, `statesServed`, `website` and `social`, and never the contact details, verification details or documents.

`PUT /api/v1/me/profile` takes onboarding's fields as a whole: one left out is saved empty, the editor's other fields stay as they are, and unknown fields are refused.

| Field | Values |
| :-- | :-- |
| `intents` | `job` and/or `volunteer` (projects are coming soon) |
| `causes` | Any of the eight cause ids |
| `skills` | Up to 30, each up to 50 characters. Spaces are tidied and repeats dropped, ignoring case |
| `availability` | `{ "hoursPerWeek": 1 to 60 or null, "modes": ["on-site", "hybrid", "remote"] }` |
| `location` | `{ "city": up to 80 characters, "state": a state or union territory of India, or "" }` |
| `onboarded` | `true` when onboarding is finished; the first time is kept |

```json
{
  "profile": {
    "intents": ["volunteer"],
    "causes": ["education", "environment"],
    "skills": ["Teaching", "Hindi", "Data entry"],
    "availability": { "hoursPerWeek": 8, "modes": ["remote"] },
    "location": { "city": "Pune", "state": "Maharashtra" },
    "completeness": 50,
    "checklist": [
      { "item": "name", "points": 10, "done": true },
      { "item": "causes", "points": 10, "done": true },
      "...",
      { "item": "cv", "points": 20, "done": false }
    ],
    "onboarded": true
  }
}
```

`PATCH /api/v1/me/profile` changes only the fields sent: any of the ones above (but `onboarded`) and these. Lists replace the saved list. Empty text, or `null`, clears a field.

| Field | Values |
| :-- | :-- |
| `name` | The account's name, 1 to 80 characters |
| `headline` | Up to 120 characters |
| `about` | Up to 2,000 characters; line breaks are kept |
| `languages` | Up to 10 of `{ "name", "level": "basic", "fluent" or "native" }`, each language once |
| `experience` | Up to 20 of `{ "title", "organization", "start": "2021-04", "end": "2023-03" or null, "current", "summary" }`, from 1950 and not in the future; `end` is needed unless `current` is true. Saved newest first |
| `education` | Up to 10 of `{ "institution", "qualification", "year" }`; `year` (when the course ended or will end, up to seven years ahead) may be null. Saved latest first |
| `links` | Up to 5 of `{ "label", "url" }`; `https://` is added to an address without it |

The CV is sent on its own to `PUT /api/v1/me/profile/cv` as the raw request body, with its name in `X-File-Name`, like the NGO logo. It must be a PDF of up to 5 MB, and it replaces the one before. The profile then has `cv: { "id", "name", "contentType", "size", "uploadedAt" }`, and `GET /api/v1/files/:id/open` downloads it. Every profile is private for now: only its owner sees it, and NGOs will see it when someone applies.

Completeness follows the spec's points: name 10, a cause 10, three or more skills 20, city 10, headline 15, experience or education 15 and a CV 20. `checklist` lists them in that order, the order the talent home suggests them, each with `done`; the first one not done is the next thing to add. Onboarding can reach 50; the profile editor adds the rest.

`GET /api/v1/me/recommendations` feeds "Roles for you" on the talent home: up to six open roles in the profile's causes (every cause when none are picked) and, when the person wants only paid roles or only volunteering, of that type, newest first. `filters` says what was used, so "See all" can open `/jobs` with the same filters. It is never cached.

```json
{
  "items": [{ "title": "Online Spoken English Tutor", "category": "education", "type": "volunteer", "...": "..." }],
  "total": 3,
  "filters": { "causes": ["education", "healthcare"], "type": "volunteer" }
}
```

#### Organizations and files

`POST /api/v1/orgs` takes the organization step's fields and needs a confirmed NGO account; the richer profile (mission, impact, states served, social pages) may be added then or later. `PATCH` takes any of the fields. The other routes are for the organization's members, and only owners and admins may change anything: a recruiter gets `403 FORBIDDEN`, and a suspended organization `403 ORGANIZATION_NOT_ACTIVE`.

| Field | Values |
| :-- | :-- |
| `name` | 2 to 120 characters. The organization's address (its slug) is made from it once and kept |
| `legalType` | `trust`, `society` or `section8` |
| `causes` | One to four cause ids |
| `description` | Up to 1,000 characters |
| `website` | Optional. `example.org` is stored as `https://example.org` |
| `city`, `state` | The city (up to 80 characters) and a state or union territory of India |
| `foundedYear` | Optional, from 1800 to this year |
| `email`, `phone` | Contact details for HireNGO staff, never shown on the public profile. The phone has 10 to 13 digits |
| `mission` | Optional. One line of up to 160 characters, such as "Every child in rural Maharashtra reads by age eight." |
| `impact` | Up to four figures, each `{ "value": "1,200", "label": "children taught" }`. The value has a digit and up to 12 characters; the label 2 to 40 |
| `statesServed` | The states and union territories it works in, stored without repeats in the list's order. Empty means only where it is based |
| `social` | `{ facebook, instagram, linkedin, x, youtube }`. Each is a page on that network's own site (`instagram.com/seva` is stored as `https://instagram.com/seva`), or empty. Networks left out are cleared |

`PUT /verification` takes `darpanId` (two letters, the year and seven digits, such as `MH/2019/0123456`; spaces are dropped and letters made capitals) and `registrationNumber` (up to 60 characters), either of which may be empty while it is a draft. Once submitted, the details and documents cannot change (`409 VERIFICATION_LOCKED`) until the review ends; after a rejection they can: `reasonCode` is the reviewer's reason (`unreadable`, `mismatch`, `not_registered` or `other`) and `reason` their note. Other organizations with the same Darpan ID or registration number are noted for the reviewer, and the NGO is not told.

The `/api/v1/admin` routes answer `404` to anyone who is not staff, so they do not show that they exist; support staff may read the queue and reviews, and a decision from them gets `403 FORBIDDEN`. A decision on an NGO whose verification changed meanwhile (another moderator decided, or it is no longer waiting) gets `409 VERIFICATION_CHANGED`. Each decision is saved together with its entry in the audit log (who, their role, before and after, the reason and note, and the IP address), which cannot be edited or deleted and is kept for two years. The NGO's owner and admins are then emailed the outcome with a link to `/org/verification`. An NGO whose owner closed it leaves the waiting queue, and a decision on it gets `409 ORGANIZATION_CLOSED`.

The scam checks run when a role is published, and when a change to an open or paused role adds a match it did not have before. They look for asking applicants for money (`fee`: registration, joining or training fees and deposits, in English, Hinglish and Hindi), a UPI ID or payment link (`payment-id`), a phone number, personal email address or chat link such as WhatsApp or Telegram (`contact`), pay under ₹5,000 or over ₹3,00,000 a month for a paid job (`pay-outlier`), and a role of the same NGO sent back or removed in the last 30 days (`repeat`). Nothing is rejected automatically: the role goes to review and out of search, with each match and the field it was found in saved on the role for the moderator. A decision on a role whose status changed meanwhile gets `409 ROLE_CHANGED`. Each decision is saved together with its audit entry, and the NGO's owner, admins and the role's author are emailed the outcome.

Changes to a team need an owner or admin; recruiters get `403 FORBIDDEN`. A team holds up to 25 members and 20 invites waiting (`409 TEAM_FULL`, `409 TOO_MANY_INVITES`), and an organization sends up to 30 invite emails an hour (`429 INVITE_LIMIT`). Inviting a member gets `409 ALREADY_MEMBER` and an address with an invite waiting `409 INVITE_PENDING`; an expired invite to the address is replaced. An invite can be sent again once a minute has passed (`429 RESEND_TOO_SOON`). Only a hash of each invite's token is stored. Accepting needs the invited address (`403 INVITE_EMAIL_MISMATCH`) and an NGO account (`403 WRONG_ACCOUNT_TYPE`) that belongs to no organization yet (`409 ALREADY_IN_ORGANIZATION`); an expired or withdrawn invite gets `410 INVITE_EXPIRED`, and a used one `409 INVITE_USED`. When the email cannot be sent, the invite is not saved (`502 EMAIL_NOT_SENT`). Closing the organization needs the owner and its name typed as shown (`400` otherwise); it ends every membership and withdraws the invites waiting in one step, and the team is not emailed. Each change to a team is saved with its entry in the audit log.

Files are sent as the raw request body, with their name in an `X-File-Name` header (URL-encoded). The server checks the size and the real type from the file's first bytes, never its name, and answers `413 FILE_TOO_LARGE` or `415 UNSUPPORTED_FILE_TYPE`. Every response with an organization carries the whole of it:

```json
{
  "organization": {
    "id": "6b24b2...",
    "name": "Seva Shiksha Trust",
    "slug": "seva-shiksha-trust",
    "legalType": "trust",
    "causes": ["education", "child-welfare"],
    "logo": { "id": "6b24b2...", "name": "logo.png", "contentType": "image/png", "size": 5120 },
    "verification": {
      "status": "pending",
      "darpanId": "MH/2009/0456789",
      "registrationNumber": "E-2241/Pune",
      "documents": [{ "kind": "registration", "file": { "id": "6b24b2...", "name": "certificate.pdf", "contentType": "application/pdf", "size": 182000 } }],
      "submittedAt": "2026-12-18T09:43:00.000Z",
      "reason": null,
      "reasonCode": null
    },
    "...": "..."
  },
  "role": "owner"
}
```

#### Sign-in

Sign-in is handled by [Better Auth](https://www.better-auth.com/) under `/api/v1/auth`; [decision 0001](docs/decisions/0001-auth-library.md) explains the choice and what is still to build. The main routes:

| Method | Endpoint | Body or query |
| :-- | :-- | :-- |
| `POST` | `/api/v1/auth/sign-up/email` | `name` (up to 80 characters), `email`, `password` (10 to 128 characters), `accountType` (`talent` or `ngo`), `ageConfirmed: true`, `acceptedTerms: true`, `callbackURL` |
| `GET` | `/api/v1/auth/verify-email` | `token` and `callbackURL`, from the link in the email. Signs the person in |
| `POST` | `/api/v1/auth/send-verification-email` | `email`, `callbackURL`. Sends a new confirmation link; the reply is the same for any address |
| `POST` | `/api/v1/auth/sign-in/email` | `email`, `password`. Answers `twoFactorRedirect: true` when a code is needed |
| `POST` | `/api/v1/auth/sign-out` | none |
| `POST` | `/api/v1/auth/request-password-reset` | `email`, `redirectTo` |
| `POST` | `/api/v1/auth/reset-password` | `token`, `newPassword` |
| `POST` | `/api/v1/auth/two-factor/verify-totp` | `code` |

A new account must confirm its email before it can sign in. Signing up with a registered email gets the same answer as a new one, and the owner is emailed instead. The session is an httpOnly cookie named `hirengo.session_token`, and requests from any origin other than `CLIENT_URL` are refused. Our own routes do the same: a `POST`, `PUT`, `PATCH` or `DELETE` whose `Origin` (or `Referer`) is not the site gets `403 ORIGIN_NOT_ALLOWED`, which with the SameSite=Lax cookie stands in for CSRF tokens. Sign-up stores the versions of the Terms of Service and Privacy Policy the person accepted. New passwords are checked against known data breaches (`PASSWORD_COMPROMISED`): only the first five characters of the password's SHA-1 hash leave the server. Five wrong passwords for one email address within 15 minutes lock sign-in for that address for 15 minutes (`429 SIGN_IN_LOCKED`, with the `minutes` left), whether or not an account uses it, so the answer never shows who is registered; signing in or resetting the password clears the count. Sessions last 30 days and renew once a day while in use; staff sessions end 12 hours after sign-in. In development, emails are printed to the API's log unless Brevo is set up.

#### Errors

Every error is JSON with a message, a code and, for validation, a message per field:

```json
{
  "message": "Some details need fixing.",
  "code": "VALIDATION_FAILED",
  "fields": {
    "category": "Unknown category. Use one of: education, healthcare, ...",
    "page": "page must be a whole number from 1 to 1000."
  }
}
```

| Status | Code |
| :-- | :-- |
| 400 | `VALIDATION_FAILED`, `BAD_REQUEST` (for example invalid JSON, or field names starting with `$`), `FILE_MISSING` |
| 401 | `UNAUTHENTICATED` |
| 403 | `FORBIDDEN`, `ACCOUNT_SUSPENDED`, `EMAIL_NOT_VERIFIED`, `WRONG_ACCOUNT_TYPE`, `ORIGIN_NOT_ALLOWED`, `ORGANIZATION_NOT_ACTIVE` |
| 404 | `NOT_FOUND` |
| 409 | `CONFLICT`, `ACCOUNT_TYPE_SET`, `ALREADY_IN_ORGANIZATION`, `VERIFICATION_LOCKED`, `TOO_MANY_DOCUMENTS` |
| 413 | `PAYLOAD_TOO_LARGE` (JSON bodies over 1 MB), `FILE_TOO_LARGE` |
| 415 | `UNSUPPORTED_FILE_TYPE` |
| 429 | `RATE_LIMITED`, with a `Retry-After` header |
| 500 | `INTERNAL`, with a `requestId`. Outside production it also carries the real message and stack. |
| 502, 503 | `STORAGE_FAILED` (the bucket did not answer), `STORAGE_OFF` (file storage is not set up) |

#### Every response

- An `X-Request-Id` header, which also appears on the matching log line.
- Security headers from helmet.
- A limit of 300 requests a minute per IP address on `/api/v1`, with `RateLimit` headers.

## Accessibility and reduced motion

- **Structure.** Every page starts with a "Skip to content" link, has `header`, `nav`, `main` and `footer` landmarks, exactly one `h1` and headings in order.
- **Keyboard.** Everything works with a keyboard, with a visible focus ring in both themes. The mobile menu keeps focus inside it and hands focus back to the menu button when it closes. After every route change, focus moves to the main content and the new page title is announced to screen readers.
- **Names and labels.** Icon-only buttons and links carry an `aria-label`, images have alt text, decorative SVGs are hidden from assistive technology and every input has a label.
- **Colour.** Text meets WCAG AA contrast in both themes. Marigold text on light backgrounds uses the deeper `accent-ink` colour.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, nothing moves on its own:
  - The partner ribbon becomes static logo grids.
  - The 3D loom renders a single still frame.
  - How it works becomes a list of cards joined by a thread.
  - The scroll thread is drawn in full.
  - Value swatches show their description under the title instead of turning over, and advisor cards stay flat.
  - The page curtain, needle cursor, loading screen and smooth scrolling are switched off, and the theme switches instantly.
- **3D safety net.** Without WebGL, the hero shows a static SVG loom and How it works shows the card list. The scenes render only while they are on screen and the tab is visible, cap the pixel ratio and release their WebGL context when you leave the page.
- **Mobile first.** Every page is checked at 360px, 768px and 1280px in both themes, with no sideways scrolling.

## Completed this week

The nine parts of the week 1 task:

- [x] **1. Client setup:** React 18.3.1 with Vite 8, Tailwind CSS v4, React Router 7 and Lucide icons
- [x] **2. Express backend:** Express 5 with Mongoose 9 and MongoDB Atlas, a health check, JSON errors and a Vite dev proxy
- [x] **3. Responsive navbar:** a scroll-aware floating bar, day/night toggle and an accessible mobile menu
- [x] **4. Landing hero:** a word-by-word headline, job search and cause tags over a 3D loom
- [x] **5. NGO partner logos carousel:** a pure CSS woven ribbon with two counter-sliding rows and a pause switch
- [x] **6. Key impact metrics:** count-up numbers over self-weaving cloth
- [x] **7. About Us page:** "The Weave", with mission and vision, values, a story timeline and the advisory board
- [x] **8. Footer:** link columns, social links, newsletter sign-up and a selvedge edge
- [x] **9. Terms of Service and Privacy Policy:** a sticky contents thread, reading progress and a contents box on small screens

Extras:

- [x] "The Thread" design system: colour tokens, type, the woven-H logo and reusable thread motifs
- [x] Interactive 3D loom behind the hero, dyed by the selected cause
- [x] "How it works" pinned 3D journey through four steps
- [x] Scroll thread drawn down the landing page
- [x] Thread curtain page transitions, with focus moved and the page title announced
- [x] Needle cursor with a trailing thread
- [x] Loom loading screen
- [x] Jobs and volunteering: a listing with search, cause chips, type and work-mode toggles, sorting and pages, a page for each role with an "Apply now" panel, and a seed script with 24 sample roles
- [x] Day and night themes that follow the OS setting, remember the visitor's choice, never flash the wrong theme on reload and switch with an indigo-dip transition

## Placeholders to replace

All copy, numbers and lists live in `client/src/data/`, so each of these is a data change, not a code change.

| What | Where | Notes |
| :-- | :-- | :-- |
| **Partner logos** | `client/public/logos/partner-1.svg` to `partner-12.svg`, with names in `client/src/data/partners.js` | Twelve fictional NGOs |
| **Stats** | `client/src/data/stats.js` | Sample figures, used by the hero, partner ribbon and impact metrics |
| **Advisors** | `client/src/data/advisors.js` | A fictional advisory board |
| **Legal text** | `client/src/data/legal/terms.js` and `privacy.js` | Placeholder text, to be replaced with text approved by a legal team |
| **Sample NGOs and roles** | `server/src/seed/organizations.js` and `opportunities.js` | Twelve fictional NGOs (the partner names) and 24 fictional roles. Their emails use `.example` addresses, so "Apply now" emails go nowhere real |
| Story milestones | `client/src/data/milestones.js` | A sample timeline for the About page |
| Contact details | `client/src/data/site.js` | `hello@hirengo.example` is a placeholder address |
| Social links | `client/src/data/socials.js` | Every link points to `#` for now |

Not built yet, and marked with a `TODO` in the code:

- **Newsletter:** the sign-up form validates the address and simulates the request until a `/api/newsletter` endpoint exists.

## What's next

The road from here to a full application is written up in two documents:

- **[Product plan](docs/PRODUCT_PLAN.md):** decisions, user roles, site map, features by phase, architecture and roadmap.
- **[MVP spec](docs/MVP_SPEC.md):** the three core journeys with acceptance criteria, plus the statuses, data model, API, notifications and definition of done for the first release.

**Phase 0: foundations** (done)

- [x] Versioned API at `/api/v1` with one error format (`message`, `code`, `fields`)
- [x] Request validation with Zod
- [x] Security headers, rate limits, request ids and structured logs
- [x] Tests: Vitest on the client and server, with API tests against an in-memory MongoDB
- [x] CI on GitHub Actions: lint, tests and build
- [x] Error tracking with Sentry for the server and the browser, on when a DSN is set
- [x] Trial of an auth library for sign-up and sign-in: Better Auth, with 21 tests ([decision 0001](docs/decisions/0001-auth-library.md))
- [x] App shell and form components for the signed-in areas: a top bar, a side rail that folds to icons, a phone tab bar with a "More" sheet, a login page, route guards for each account type and demo accounts in the seed
- [x] Demo deployment on Render, live at [hirengo.onrender.com](https://hirengo.onrender.com) ([Deploy the demo](#deploy-the-demo))

**Phase 1: identity and profiles** (in progress)

- [x] Sign-up for job seekers, volunteers and NGOs: email confirmation, "Check your email", password reset, a breached-password check and stored consents
- [x] Email through Brevo ([decision 0003](docs/decisions/0003-email-provider.md))
- [x] Log in and sign up in the navbar, and the signed-in account there
- [x] "Continue with Google" on the sign-up and log-in pages, when it is set up. A new Google account chooses job seeker or NGO on `/welcome`, with the 18+ and Terms boxes
- [x] Talent onboarding: four skippable steps (intent, causes, skills, availability) behind the confirmation link, saved to the talent profile with its completeness score
- [x] Origin check on the API's own write routes
- [x] NGO onboarding: the organization with its logo, verification details and documents sent for review, and a look at posting the first role, behind the confirmation link. The NGO home shows the organization and where its verification stands
- [x] File storage on Backblaze B2, with private files and five-minute links ([decision 0004](docs/decisions/0004-file-storage.md))
- [x] Talent home: "Roles for you" (open roles in the person's causes and type, with "See all" opening the listing with the same filters) and the profile card (completeness as a loom and the next thing to add)
- [x] Several causes at once in the jobs listing's filters
- [x] The talent profile editor at `/app/profile`: headline, about, experience, education, skills, languages, links and a PDF CV, each saved on its own beside a preview of what NGOs see, with the completeness meter opening the next part to add
- [x] The staff review of NGO verifications at `/admin/verifications`: a queue oldest first with automatic checks (Darpan ID format, the same ID or number elsewhere, the contact email's domain), approve with badges or send back with a reason and a note, revoke, emails to the NGO's owner and admins, and every decision in an audit log that cannot be changed
- [x] Team invites at `/org/team`: owners and admins invite by email as Admin or Recruiter with a link that works for seven days, send it again or withdraw it, change roles and remove members, and the owner hands over ownership. The invite page leads through sign-up or log-in and back to join; recruiters can only look
- [x] Account settings at `/app/settings`, `/org/settings` and `/admin/settings`: the name, changing the password (with an email to say it changed, also after a reset), the devices signed in with sign-out for each, and "Sign out everywhere". Changing the email address, email preferences, and downloading or deleting data come later
- [x] The rest of the Week 1 brief: a city filter, the filters in a sidebar beside the results (behind a "Filters" button on phones), the sort beside the results, buttons to share each role, and "Apply now"
- [x] The last of Phase 1: five wrong passwords lock sign-in for an email address for 15 minutes, staff sessions end 12 hours after sign-in, and the owner can close the organization from `/org/team`
- [x] Phase 2, step 1: roles are now opportunities that belong to organizations, with draft, in review, open, paused and closed statuses. They are listed only while open and their NGO is verified and active, approving or revoking an NGO lists or unlists its roles, and closing an NGO closes them. The API moved to `/api/v1/opportunities`
- [x] Phase 2, step 2: the roles page at `/org/opportunities`, where any member sees every role by status and pauses, resumes, closes, deletes a draft or duplicates a role. A role that moves the rules forbid gets `409 INVALID_TRANSITION`, a role of another organization `404`, and each change is saved with an audit entry
- [x] Phase 2, step 3: the posting wizard at `/org/opportunities/new`, in five steps with screening questions. Drafts save as they are written and any draft, open or paused role can be edited from the roles page. Only verified NGOs publish, and a published role goes live on `/jobs` and the NGO's profile straight away
- [x] Phase 2, step 4: scam checks on publishing and on changes to live roles (fees, payment IDs, contact details, unusual pay, a recent rejection) that send a role to review instead of rejecting it, and the review at `/admin/opportunities` with every match marked, where moderators approve, send back with a reason and a note, or remove a role. The NGO sees roles in review on its roles page, the team's note in the wizard, and the rules on the Preview
- [x] Phase 2, step 5: saved roles. Job seekers and volunteers save a role from its card or its page and find it at `/app/saved`, up to 200; a role that closes stays there, marked closed, until they remove it. Visitors are asked to log in first
- [x] Phase 2, step 6: state and commitment filters on `/jobs` beside "Closing soon", closed role pages that stay up for 90 days with a "This role has closed" notice and similar open roles, and an hourly job that closes roles past their deadline (reason `deadline`) and emails whoever posted them

Later in the plan:

- [x] The NGO profile editor at `/org/profile`: mission, impact figures, causes and states, website and social pages, the logo and the staff contact, each saved on its own beside a live preview
- [x] Public NGO profiles at `/ngos/:slug` and the NGO directory at `/ngos`: verified NGOs only, with search, cause and state filters, what HireNGO checked, impact figures and open roles, linked from each role's page and, once verified, from the profile editor
- [x] Opportunity posting for NGOs ("Post a Job" leads to NGO sign-up, or to the posting wizard once signed in)
- [ ] Applying on the site instead of by email
- [ ] Newsletter endpoint

## Author

Built by **Safdar Ali Rajpura** · [@SafdarAliRajpura](https://github.com/SafdarAliRajpura)

If you like where HireNGO is going, a ⭐ on the repo is always appreciated.

<br />

<div align="center">
  <sub>Woven with care · Jobs and volunteering with NGOs</sub>
</div>
