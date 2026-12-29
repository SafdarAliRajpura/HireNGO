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

<br />
<br />

[Overview](#overview) · [Features](#features) · [Tech stack](#tech-stack) · [Getting started](#getting-started) · [API](docs/API.md) · [Deploy](docs/DEPLOYMENT.md) · [Roadmap](#roadmap)

</div>

<br />

## Overview

HireNGO is a home for work that does good. NGOs can share paid roles and volunteering opportunities, and people who want to give their time, or build a career in the social sector, can find the causes that matter to them.

This repository is a MERN monorepo: a React single-page app in `client/` and an Express and MongoDB Atlas API in `server/`, deployed together as one service on Render. It covers the whole loop: NGOs sign up, get verified and post roles; job seekers and volunteers build a profile, find roles and save them; and HireNGO's moderators review NGOs and flagged roles.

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

## Features

**For job seekers and volunteers**

- Search open roles by cause, UN Sustainable Development Goal (SDG), state, city, paid, volunteer, internship or fellowship, commitment and work mode, with the filters kept in the URL
- Internships at `/internships`, filtered by stipend, academic credit and length as well
- Fellowships at `/fellowships`, with a short "What's a fellowship?" intro, filtered by stipend, length, cohort start and who can apply
- An FAQ at `/faq` in three groups (general, job seekers and NGOs), with a search across all of them and a link to every question
- Contact us at `/contact`: pick a topic, write a message and get a reference and a confirmation email
- Sign up with email or Google, then four short onboarding steps: intent, causes, skills and availability
- A profile editor with a live preview of what NGOs see, a completeness meter and a PDF CV
- "Roles for you" on the home page, and saved roles at `/app/saved`
- Apply by email from each role's page, and share it to WhatsApp, LinkedIn, X or email

**For NGOs**

- Onboarding with a logo, verification details and documents sent for review
- A public profile in the NGO directory once verified, with the UN goals it works towards; the directory filters by cause, UN goal and state
- Team invites by email, with Owner, Admin and Recruiter roles
- A five-step posting wizard for paid jobs, volunteer roles, internships (with their stipend, length and academic credit) and fellowships (with their stipend, length, cohort start and who can apply), screening questions and drafts that save as you type, plus pause, resume, close and duplicate for live roles

**For HireNGO staff**

- A verification queue with automatic checks, badges and send-backs with a reason, recorded in an audit log that can't be edited
- Scam checks on every published role (fees, payment IDs, contact details, unusual pay) that send risky roles to a review queue instead of going live
- An FAQ editor at `/admin/faq` to add, edit, reorder and hide the questions on the FAQ page, each change saved in the audit log
- An inbox at `/admin/contact` for Contact us messages: reply by email and mark them handled, with a copy of each to the team's inbox

**Under the hood**

- A versioned REST API with Zod validation, one error format, security headers, rate limits, origin checks and structured logs
- Better Auth sessions, a breached-password check and sign-in lockout after repeated wrong passwords
- Private file storage on Backblaze B2, opened through links that last five minutes
- Vitest and Supertest tests against an in-memory MongoDB, run by GitHub Actions on every push
- Accessible and mobile first, with a reduced-motion version of every animation (see [Accessibility](#accessibility-and-reduced-motion))

## The Thread

The whole interface grows from one idea: **every person and every cause is a thread, and HireNGO weaves them together like cloth on a handloom.** Stitched borders, glowing knots, woven textures and a single marigold thread run through the design, in a warm khadi day theme and a deep indigo night theme. The motifs stay modern and quiet, so the idea is felt rather than spelled out.

<details>
<summary><b>Section by section</b></summary>

| Section | What it does |
| :-- | :-- |
| **Navbar** | A transparent bar that turns into a floating pill once the page scrolls, and slips away while you read down the page. It links to Home, Jobs, Internships, Fellowships, NGOs and About Us, and holds a stitched-outline button, a day/night toggle, an account button and a mobile menu that keeps keyboard focus inside it. Visitors get Sign up and Log in; signed-in people get their avatar, a link to their workroom and Sign out. "Post a Job" leads NGOs to sign up, or to the posting wizard once signed in. |
| **Hero** | The headline rises word by word over a 3D loom of swaying warps, marigold wefts and glowing knots. Choosing a cause tag dyes the loom in that cause's colour, and the search bar leads to the jobs listing. |
| **Partner ribbon** | Twelve partner NGO logos on a tilted woven ribbon, in two rows sliding in opposite directions like warp and weft. It is pure CSS, pauses on hover or focus and has a "Pause logos" switch. |
| **Impact metrics** | NGOs, jobs and volunteers count up once, each over a small cloth that weaves itself row by row as its number grows. |
| **How it works** | A pinned, scroll-driven 3D journey: the thread passes through a needle (Search), twists with a second thread (Match), weaves into cloth (Join) and blooms (Impact). |
| **Scroll thread** | One marigold thread draws itself down the landing page as you scroll, looping past each heading on alternate sides. |
| **About, "The Weave"** | A weave header that drifts with the pointer, mission and vision cards tied by a knotted thread, values as fabric swatches that turn over, a story timeline stitched on scroll and advisor cards that tilt toward the cursor. |
| **Terms and Privacy** | Readable legal pages with a sticky contents list that follows the reader along a thread, a reading-progress bar and an "On this page" box on small screens. |
| **Footer** | A deep indigo band that opens with a woven selvedge. It has link columns (the platform's pages with How it works and For NGOs, then About Us, FAQ and Contact us, then the legal pages), social links, a newsletter sign-up with inline validation and a giant cropped wordmark. |
| **Page transitions** | Internal links close a curtain of indigo threads over the page and part it on the new one. Focus moves to the new page's content and its title is announced. |
| **Needle cursor** | On a mouse or trackpad, a small needle dot trails a fading thread and becomes a stitched ring over links and buttons. |
| **Loading screen** | Threads spiral in from the edges and are pulled into a glowing knot, which blooms into the woven-H logo with the wordmark and a progress thread that fills as the page loads. Then the screen unweaves row by row, each row trailing a marigold thread. Later loads in the same session get a shorter version. |
| **Indigo dip** | Switching to night dips the page in indigo: the dye rises from the bottom behind a soft, sloshing line and creeps up the threads ahead of it. Switching to day lifts the cloth out and the dye drains away from the top. |

Reusable motifs live in `client/src/components/thread/`: `StitchBorder`, `ThreadUnderline`, `Knot`, `WovenPattern`, `ScrollThread`, `Selvedge`, `StitchLine`, `ThreadLine`, `LooseThread` and `TyingKnot`.

</details>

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

- **Frontend:** React 18.3, React Router 7, Vite 8, Tailwind CSS v4, Motion, Lenis and raw three.js
- **Backend:** Node.js 20.19+, Express 5, Mongoose 9 on MongoDB Atlas, Zod, helmet and pino
- **Sign-in:** Better Auth (email, Google and two-factor)
- **Services:** Brevo for email, Backblaze B2 for files, Sentry for errors
- **Quality:** Vitest, Supertest, mongodb-memory-server, oxlint and GitHub Actions
- **Hosting:** Render, from `render.yaml`

React stays on 18.3.1 on purpose. That is why routing uses `react-router` 7 (imported from `"react-router"`) and the 3D scenes use raw three.js: the current React wrappers for three.js need React 19.

<details>
<summary><b>Every package and version</b></summary>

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

</details>

## Project structure

```text
HireNGO/
├── client/        React app (Vite, Tailwind CSS v4, three.js)
├── server/        Express API (MongoDB, Better Auth, Zod)
├── docs/          product plan, MVP spec, decision records, API reference, deployment guide
├── render.yaml    Render Blueprint: one service for the app and the API
└── .github/       CI: lint, tests and build on every push and pull request
```

<details>
<summary><b>Full tree</b></summary>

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

</details>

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
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Turn on "Continue with Google" on the sign-up and log-in pages: an OAuth client from Google Cloud whose redirect URI is the site's address plus `/api/v1/auth/callback/google` (see [Deploy the demo](docs/DEPLOYMENT.md)). Leave empty to keep the button hidden | none |
| `SENTRY_DSN` | Error tracking: the DSN of a Sentry Node.js project. Leave empty to keep it off | none |
| `BREVO_API_KEY` | Sends email through [Brevo](https://www.brevo.com), together with `EMAIL_FROM`. Without both, development prints each email to the API log and production sends none | none |
| `EMAIL_FROM` | The sender address for emails, added and verified in Brevo | none |
| `CONTACT_INBOX` | The team's email address that gets a copy of every Contact us message, with replies going to the sender. Leave empty to read them only at `/admin/contact` | none |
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

From the repository root, load 12 fictional NGOs and 32 open roles (five of them internships and four fellowships) into your database:

```bash
npm run seed
```

It replaces whatever is in the `ngos` and `jobs` collections, and lists the same 12 NGOs in the NGO directory (`/ngos`) as verified organizations, replacing the ones an earlier seed listed. Organizations that people made are left alone, and a sample NGO whose address one of them already uses is skipped. Run it again any time to reset the sample roles; their posting and closing dates are counted from the day you run it, so they stay current. The first seed also adds 15 starter questions to the FAQ; once there are questions, staff own them, so later seeds leave them alone.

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

## Deployment

The demo is live at **https://hirengo.onrender.com**. It runs as one free web service on [Render](https://render.com) that builds the React app and serves it from the same address as the API, described by [`render.yaml`](render.yaml). Every push to `master` deploys once the GitHub checks pass.

The step-by-step setup (database user, Brevo email, Backblaze storage, Google sign-in, Sentry and the Render Blueprint) is in **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

## Scripts

| Command (from the repository root) | What it does |
| :-- | :-- |
| `npm run dev:client` | Start the client dev server |
| `npm run dev:server` | Start the API with auto-restart |
| `npm run seed` | Load the sample NGOs and their roles, and the demo accounts |
| `npm run email:preview` | Write every email to HTML files to open in a browser |
| `npm test` | Run the server tests, then the client tests |
| `npm run lint` | Lint the server, then the client |
| `npm run build` | Build the client |

<details>
<summary><b>Scripts in <code>client/</code> and <code>server/</code></b></summary>

| Where | Command | What it does |
| :-- | :-- | :-- |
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

</details>

## API

The API is versioned under `/api/v1`, with a health check at `/api/health`. It covers the public listing and NGO directory, the signed-in account and profile, saved roles and recommendations, organizations, teams and invites, opportunities and their review, files, and sign-in through Better Auth.

Every web route and API endpoint, with parameters, example responses and error codes, is documented in **[docs/API.md](docs/API.md)**.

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

## Roadmap

- **Done:** foundations (Phase 0); identity and profiles (Phase 1); opportunities with posting, review, scam checks, saved roles and filters (Phase 2, steps 1 to 6); the NGO profile editor and the public NGO directory; UN goals (SDGs) on NGOs and roles with a filter (Week 2, step 1); internships with stipend, credit and length filters (Week 2, step 2); fellowships with stipend, length, cohort start and who-can-apply filters (Week 2, step 3); the FAQ, with a staff editor (Week 2, step 4); Contact Us, with a staff inbox (Week 2, step 5); Internships and Fellowships in the navbar, FAQ and Contact us in the footer (Week 2, step 6)
- **Next:** applying on the site instead of by email, and the newsletter endpoint

The full plan is in the [product plan](docs/PRODUCT_PLAN.md) and the [MVP spec](docs/MVP_SPEC.md), and everything built so far, week by week, is in the [progress log](docs/PROGRESS.md). Sample content that still needs replacing is listed there too.

## Author

Built by **Safdar Ali Rajpura** · [@SafdarAliRajpura](https://github.com/SafdarAliRajpura)

If you like where HireNGO is going, a ⭐ on the repo is always appreciated.

<br />

<div align="center">
  <sub>Woven with care · Jobs and volunteering with NGOs</sub>
</div>
