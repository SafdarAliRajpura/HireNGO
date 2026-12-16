<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.png">
  <img alt="HireNGO: jobs and volunteering with NGOs. Where people and causes are woven together." src="docs/banner-light.png" width="100%">
</picture>

<br />
<br />

**A web platform that connects NGOs with job seekers and volunteers.**

<br />

<a href="#tech-stack"><img alt="React 18.3" src="https://img.shields.io/badge/React-18.3-f2a20c?style=flat-square&logo=react&logoColor=white&labelColor=1b1f4b"></a>
<a href="#tech-stack"><img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-f2a20c?style=flat-square&logo=vite&logoColor=white&labelColor=1b1f4b"></a>
<a href="#tech-stack"><img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind%20CSS-v4-f2a20c?style=flat-square&logo=tailwindcss&logoColor=white&labelColor=1b1f4b"></a>
<a href="#tech-stack"><img alt="Express 5" src="https://img.shields.io/badge/Express-5-f2a20c?style=flat-square&logo=express&logoColor=white&labelColor=1b1f4b"></a>
<a href="#tech-stack"><img alt="MongoDB Atlas" src="https://img.shields.io/badge/MongoDB-Atlas-f2a20c?style=flat-square&logo=mongodb&logoColor=white&labelColor=1b1f4b"></a>
<a href="#prerequisites"><img alt="Node.js 20.19 or newer" src="https://img.shields.io/badge/Node.js-%E2%89%A5%2020.19-f2a20c?style=flat-square&logo=nodedotjs&logoColor=white&labelColor=1b1f4b"></a>
<a href="#roadmap"><img alt="Status: in development" src="https://img.shields.io/badge/status-in%20development-f6f1e7?style=flat-square&labelColor=1b1f4b"></a>

<br />
<br />

[Overview](#overview) · [Preview](#preview) · [Features](#features) · [Tech stack](#tech-stack) · [Getting started](#getting-started) · [API](#api) · [Design system](#design-system-the-thread) · [Roadmap](#roadmap)

</div>

<br />

## Overview

HireNGO is a home for work that does good. NGOs can share paid roles and volunteering opportunities, and people who want to give their time, or build a career in the social sector, can find the causes that matter to them.

The whole interface is built around one idea, **"The Thread"**: every person and every cause is a thread, and HireNGO weaves them together like cloth on a handloom. Stitches, knots, woven textures and a marigold thread run through the design, in a warm khadi day theme and a deep indigo night theme.

> [!NOTE]
> HireNGO is in active development. The design system, the client foundations and the API skeleton are in place; the job and volunteering features come next. See the [roadmap](#roadmap).

## Preview

<table>
  <tr>
    <td width="50%"><img src="docs/preview-light.png" alt="HireNGO hero section in the day (khadi) theme"></td>
    <td width="50%"><img src="docs/preview-dark.png" alt="HireNGO hero section in the night (indigo) theme"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Day</b> · khadi</sub></td>
    <td align="center"><sub><b>Night</b> · indigo</sub></td>
  </tr>
</table>

## Features

What is built so far:

- 🧵 **"The Thread" design system** with colour tokens, Fraunces and Manrope type, and a woven-H logo
- 🌗 **Day and night themes** that follow the OS setting, remember the visitor's choice and never flash the wrong theme on reload
- 🪡 **Thread motifs**: stitched borders, hand-drawn underlines, glowing knots and woven backgrounds as reusable components
- ✨ **Considered motion**: staggered section reveals and Lenis smooth scrolling, all turned off for reduced motion
- 🧊 **3D-ready**: a three.js stage helper that caps pixel ratio, renders only while visible and cleans up fully
- ♿ **Accessible by default**: semantic landmarks, labelled icon buttons, visible focus rings and AA colour contrast
- 🔌 **REST API skeleton**: Express 5 and MongoDB Atlas through Mongoose 9, with a health check and JSON errors
- 🔁 **Smooth local setup**: the Vite dev server proxies `/api` to the API, so there is no CORS juggling

## Tech stack

| Layer | Tools |
| :-- | :-- |
| **Frontend** | React 18.3 · Vite 8 · React Router 7 · Tailwind CSS v4 |
| **Motion & 3D** | Motion · Lenis · three.js |
| **Icons & type** | Lucide · Simple Icons · Fraunces · Manrope |
| **Backend** | Node.js 20.19+ · Express 5 · Mongoose 9 |
| **Database** | MongoDB Atlas |
| **Tooling** | oxlint · nodemon |

## Project structure

```text
HireNGO/
├── client/                     React app (Vite)
│   ├── index.html              meta tags, favicon, no-flash theme script
│   ├── vite.config.js          React + Tailwind plugins, /api dev proxy
│   └── src/
│       ├── components/
│       │   ├── brand/          Logo
│       │   ├── layout/         SmoothScroll, ThemeToggle
│       │   └── thread/         StitchBorder, ThreadUnderline, Knot, WovenPattern
│       ├── data/               all copy and content
│       ├── hooks/              usePrefersReducedMotion, useScrollTo
│       ├── lib/motion.js       shared easing and reveal variants
│       ├── theme/              ThemeProvider, useTheme
│       ├── three/base.js       three.js stage helper
│       ├── index.css           design tokens, keyframes, base styles
│       └── App.jsx
├── server/                     Express API
│   ├── .env.example
│   └── src/
│       ├── config/db.js        MongoDB connection
│       ├── controllers/
│       ├── middleware/         notFound, errorHandler
│       ├── models/
│       ├── routes/             /api router and route modules
│       ├── app.js              Express app
│       └── server.js           entry point
└── docs/                       images for this README
```

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) **20.19 or newer**
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (the free tier is enough)

### 1. Clone the repository

```bash
git clone https://github.com/SafdarAliRajpura/HireNGO.git
cd HireNGO
```

### 2. Install dependencies

```bash
cd client && npm install
cd ../server && npm install
```

### 3. Configure the API

Copy the example environment file and add your Atlas connection string:

```bash
cp server/.env.example server/.env
```

| Variable | Description | Default |
| :-- | :-- | :-- |
| `PORT` | Port the API listens on | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |
| `MONGODB_URI` | MongoDB Atlas connection string | **required** |
| `CLIENT_URL` | Origin allowed by CORS | `http://localhost:5173` |

> [!TIP]
> If your database password contains special characters such as `@`, `#` or `/`, URL-encode them in `MONGODB_URI` (for example `@` becomes `%40`).

### 4. Run it

Start the API and the app in two terminals:

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev
```

```bash
# Terminal 2: app on http://localhost:5173
cd client
npm run dev
```

Open **http://localhost:5173**. During development, requests to `/api` are proxied to the API.

### Scripts

| Folder | Command | What it does |
| :-- | :-- | :-- |
| `client` | `npm run dev` | Start the Vite dev server with hot reload |
| `client` | `npm run build` | Build for production into `client/dist` |
| `client` | `npm run preview` | Serve the production build locally |
| `client` | `npm run lint` | Lint the code with oxlint |
| `server` | `npm run dev` | Start the API and restart it on changes |
| `server` | `npm start` | Start the API with Node |

## API

Base URL in development: `http://localhost:5000/api` (or `/api` from the client through the proxy).

| Method | Endpoint | Description |
| :-- | :-- | :-- |
| `GET` | `/api/health` | Service and database status |

```json
{
  "status": "ok",
  "db": "connected",
  "uptime": 12.34
}
```

Errors are returned as JSON, `{ "message": "..." }`, with a stack trace outside production. Unknown routes return `404`.

## Design system: "The Thread"

<img src="docs/palette.png" alt="HireNGO colour palette: day (khadi) and night (indigo) theme tokens, plus a dye colour for each cause" width="100%">

- **Colour.** CSS variables switch with `data-theme` on `<html>` and are exposed to Tailwind as `bg-bg`, `text-fg`, `text-accent-ink` and friends. `accent-ink` keeps marigold text at WCAG AA contrast on khadi.
- **Type.** Fraunces, with its soft and "wonky" axes, sets the headings, and emphasis words turn italic and marigold. Manrope handles body text and UI.
- **Surfaces.** Cards lift on hover and reveal a stitched hem, primary buttons catch a "thread pull" shine, and a faint grain gives every page a handmade, fabric feel.
- **Motion.** Sections fade and rise into view with a gentle stagger. Every animation has a reduced-motion fallback, and nothing important appears only through animation.

| Motif | What it does |
| :-- | :-- |
| `StitchBorder` | A dashed stitch outline whose dashes run along on hover |
| `ThreadUnderline` | A hand-drawn marigold stroke that draws itself under a heading word |
| `Knot` | A small glowing marigold dot with a soft pulse |
| `WovenPattern` | A plain-weave SVG background with colour, density and opacity controls |

## Roadmap

- [x] Client scaffold with React 18, Vite and Tailwind CSS v4
- [x] "The Thread" design system: tokens, day and night themes, motifs and logo
- [x] Express API with a MongoDB Atlas connection and health check
- [ ] Home page: hero, cause categories, featured opportunities and a partner NGO marquee
- [ ] Opportunity listings with search and filters by cause and location
- [ ] NGO profiles and opportunity posting
- [ ] Sign-up and login for job seekers, volunteers and NGOs
- [ ] Deployment

## Author

Built by **Safdar Ali Rajpura** · [@SafdarAliRajpura](https://github.com/SafdarAliRajpura)

If you like where HireNGO is going, a ⭐ on the repo is always appreciated.

<br />

<div align="center">
  <sub>Woven with care · Jobs and volunteering with NGOs</sub>
</div>
