# HireNGO product plan

> **Status:** planning. Last updated 17 December 2026.
> **Companion document:** [MVP spec](MVP_SPEC.md), the screens, rules, data model and API for the first release.

HireNGO started as a landing site with a jobs listing. This plan turns it into a full web application where NGOs hire staff, volunteers and freelancers, and where people find work that fits their skills, time and causes.

## Contents

1. [Decisions](#1-decisions)
2. [Product overview](#2-product-overview)
3. [Users, roles and permissions](#3-users-roles-and-permissions)
4. [Site map](#4-site-map)
5. [Features by phase](#5-features-by-phase)
6. [Architecture](#6-architecture)
7. [Visual and UX direction](#7-visual-and-ux-direction)
8. [Roadmap](#8-roadmap)
9. [Go-live checklist](#9-go-live-checklist)
10. [Open items](#10-open-items)

---

## 1. Decisions

| # | Topic | Decision |
| :-- | :-- | :-- |
| 1 | Product shape | **Hybrid.** Paid jobs and volunteer openings at launch; paid freelance projects (proposals, contracts, milestones) in Phase 2. |
| 2 | Who posts | **Registered NGOs only:** trusts, societies and Section 8 companies. Companies (CSR) and social enterprises are later ideas. |
| 3 | Revenue | **None for now.** Free for everyone. No plans, commission or featured listings. |
| 4 | Project payments | **Held on the platform.** The NGO funds each milestone through Razorpay; it is released to the freelancer when the NGO approves the work. Test mode until the site goes live. |
| 5 | Context | **Built by one developer as a company project.** Not a public site yet; it should be ready to go live later without a rewrite. |
| 6 | NGO verification | Manual document review by an admin, plus a format check on the NGO Darpan ID. No paid verification API. |
| 7 | Minimum age | 18+ only. |
| 8 | Sign-in | A proven auth library with email and password, email verification and Google sign-in. No SMS OTP. The library is chosen after a short trial in Phase 0. |
| 9 | SEO rendering | Deferred until going live; the single-page app is enough for now. |
| 10 | Applying | On the site only. The "Apply by email" button is replaced. |
| 11 | Smart matching | Phase 2. Rule-based scoring first; vector embeddings behind a feature flag so any API cost stays optional. |

Rows 6 to 11 are working defaults and can change.

---

## 2. Product overview

**Purpose:** one trusted place where Indian NGOs find the people they need, and where people find meaningful work that fits their skills, time and causes.

| Segment | Who | Main need |
| :-- | :-- | :-- |
| Job seekers | Graduates and people moving into the social sector | Real, verified jobs with clear pay |
| Volunteers | Students, working professionals, retirees | Flexible roles and proof of what they gave |
| Freelancers and pro bono experts | Designers, developers, writers, lawyers, accountants | Short, well-scoped projects and safe payment |
| NGOs | From grassroots groups with no HR team to large foundations | Reach skilled people and screen them quickly |
| Platform staff | Trust and safety, support | Keep scams out and help users |

**Value proposition**

- **For talent:** every NGO is verified, every role states its pay or time commitment, applying takes two minutes, and your impact builds into a record you can share.
- **For NGOs:** a motivated, skilled talent pool, matching that does the first screening, and a simple hiring pipeline, all free.

**North-star metric:** successful matches per month, meaning hires plus volunteer engagements confirmed by the NGO.

### Differentiators

| Name | What it is | Why it matters |
| :-- | :-- | :-- |
| **Thread Match** | Matching on skills, causes, availability, language and location, with a plain-language reason for every match ("4 of 5 skills, speaks Hindi, free on weekends"). | Job boards rank by keywords. This ranks by fit with the cause, in both directions. |
| **Impact Ledger** | Volunteer hours and outcomes confirmed by the NGO, issued as certificates with a QR code and a public `/verify` page (Open Badges 3.0). | A portable, trustworthy record of social impact. |
| **Trust Loom** | NGO verification (Darpan ID, 12A/12AB, 80G, CSR-1, FCRA where relevant), a strict "never pay to apply" rule with automatic scam flags, and a public transparency score. | Job scams are common. Trust is the product. |
| **Weaves** | An NGO posts a short skill sprint and HireNGO helps assemble a small team (say a designer, a developer and a writer) with a shared workspace for tasks, files, check-ins and milestones. | NGOs often need a small team for a few weeks, not one hire. |
| **CSR Bridge** (later idea) | Companies match employee volunteers to verified NGO needs and report hours for CSR. | Would need companies as a new account type, so it waits. |

Also planned: Hindi and regional languages, WhatsApp alerts and a low-data mode for budget phones.

---

## 3. Users, roles and permissions

- **Guest:** browses and searches roles and NGOs, reads stories, checks certificates.
- **Talent:** one account; chooses one or more intents (job, volunteer, project), which shape recommendations.
- **NGO member:** belongs to one organization with a role:
  - **Owner:** everything, including team and deleting the organization.
  - **Admin:** everything except ownership.
  - **Recruiter:** opportunities and applicants.
  - **Finance** (Phase 2): project payments only.
- **Platform admin:** sub-roles Super admin, Moderator and Support. Least privilege; every admin action is written to an audit log.

| Capability | Guest | Talent | NGO Recruiter | NGO Admin / Owner | Platform admin |
| :-- | :-: | :-: | :-: | :-: | :-: |
| Browse and search roles and NGO profiles | ✓ | ✓ | ✓ | ✓ | ✓ |
| Build a profile, upload a CV, set visibility | — | ✓ | — | — | view (audited) |
| Apply, withdraw | — | ✓ | — | — | — |
| Save roles and searches, receive alerts | — | ✓ | — | — | — |
| Edit the organization profile, submit verification | — | — | — | ✓ | review |
| Post, edit, pause or close roles | — | — | ✓ | ✓ | moderate |
| Manage the applicant pipeline and private notes | — | — | ✓ | ✓ | — |
| Invite and remove team members | — | — | — | ✓ | — |
| Message about an application | — | ✓ | ✓ | ✓ | reports only (audited) |
| Report a role, organization or message | — | ✓ | ✓ | ✓ | — |
| Approve volunteer hours (Phase 2) | — | — | ✓ | ✓ | revoke |
| Fund and release milestones (Phase 2) | — | — | — | ✓ (+ Finance) | — |
| Receive payouts (Phase 2) | — | ✓ | — | — | — |
| Write reviews (Phase 2) | — | after an engagement | ✓ | ✓ | moderate |
| Verify NGOs, suspend users, resolve reports | — | — | — | — | ✓ |

---

## 4. Site map

Pages marked ✓ exist today.

### Public

| Page | Route | Purpose and key parts |
| :-- | :-- | :-- |
| Home ✓ | `/` | Hero search, causes, partners, impact, how it works. Add a "For NGOs" call to action. |
| Opportunities ✓ | `/jobs` | Search, filters, cards, pages. Add a state and city filter and "Save this search". |
| Role page ✓ | `/jobs/:slug` | Full role, NGO panel, related roles. Apply on the site; add share and report. |
| NGO directory | `/ngos` | Verified NGOs by cause and state, with badges and open-role counts |
| NGO profile | `/ngos/:slug` | Mission, verification panel, open roles, impact |
| Talent profile (opt-in) | `/talent/:handle` | Skills, causes, Impact Ledger, reviews (Phase 2) |
| For NGOs | `/for-ngos` | How hiring and verification work |
| Impact stories | `/stories`, `/stories/:slug` | Editorial stories (Phase 2) |
| Help centre | `/help` | Articles and contact |
| Trust and safety | `/trust` | Anti-scam policy, how to report, verification explained |
| Certificate check | `/verify/:code` | Confirms a certificate (Phase 2) |
| About ✓, Terms ✓, Privacy ✓, 404 ✓ | various | Company and legal pages |

### Sign-in and onboarding

| Page | Route | Purpose |
| :-- | :-- | :-- |
| Sign up | `/signup` | "I'm looking for work" or "I represent an NGO"; Google or email; consent |
| Log in | `/login` | Email and password or Google |
| Forgot and reset password | `/forgot-password`, `/reset-password` | Recovery |
| Verify email | `/verify-email` | Confirms the address |
| Talent onboarding | `/onboarding/talent` | Intent → causes → skills → availability; ends on matching roles |
| NGO onboarding | `/onboarding/ngo` | Organization details → verification documents → first role draft |
| Accept invite | `/invite/:token` | Join an NGO team |

### Talent area (`/app`)

| Page | Route | Purpose |
| :-- | :-- | :-- |
| Home | `/app` | Suggested roles, application statuses, to-dos |
| Profile | `/app/profile` | Editor with a completeness meter, CV upload |
| Applications | `/app/applications`, `/app/applications/:id` | Tracker with a status timeline, messages |
| Saved | `/app/saved` | Saved roles and saved searches with alerts |
| Messages | `/app/messages` | Conversations about applications |
| Projects (Phase 2) | `/app/projects/:id` | Workspace with milestones |
| Earnings (Phase 2) | `/app/earnings` | Payouts and receipts |
| Impact (Phase 2) | `/app/impact` | Hours and certificates |
| Settings | `/app/settings` | Account, notifications, privacy, export or delete data |

### NGO area (`/org`)

| Page | Route | Purpose |
| :-- | :-- | :-- |
| Overview | `/org` | Open roles, new applicants, verification status |
| Organization profile | `/org/profile` | Public profile editor |
| Verification | `/org/verification` | Documents and status |
| Team | `/org/team` | Members, roles, invites |
| Opportunities | `/org/opportunities`, `/org/opportunities/new`, `/org/opportunities/:id/edit` | List, posting wizard, preview, publish, pause, close |
| Pipeline | `/org/opportunities/:id/applicants` | Board and list views, filters, bulk actions |
| Applicant | `/org/applicants/:id` | Profile, answers, CV, timeline, private notes, messages |
| Messages | `/org/messages` | Conversations |
| Talent search (Phase 2) | `/org/talent` | Find and invite talent |
| Projects (Phase 2) | `/org/projects` | Contracts and milestones |
| Volunteer hours (Phase 2) | `/org/hours` | Approve hours, issue certificates |
| Settings | `/org/settings` | Notifications |

### Platform admin (`/admin`)

Dashboard, verification queue, reports queue, roles in review, users, organizations, list management (causes, skills, cities), audit log. Phase 2 adds disputes and payments.

---

## 5. Features by phase

### MVP

| Feature | User story |
| :-- | :-- |
| Accounts and roles | As a visitor, I want to sign up with Google or email as talent or as an NGO, so that I get the right tools. |
| Talent profile and CV | As talent, I want to build my profile once, so that I can apply in one click. |
| NGO verification | As an NGO owner, I want to submit my registration documents, so that my organization is verified and can publish roles. |
| Team accounts | As an NGO owner, I want to invite colleagues, so that hiring does not depend on one login. |
| Role posting | As a recruiter, I want to post a paid or volunteer role with screening questions, so that I get relevant applicants. |
| Search and discovery | As talent, I want typo-tolerant search with cause, type, work mode and location filters, so that I find a fit fast. |
| Applying | As talent, I want to apply with my profile and answer the questions, so that I am not emailing CVs around. |
| Applicant pipeline | As a recruiter, I want to move applicants through stages, keep private notes and reply in bulk, so that I hire quickly and nobody is left waiting. |
| Application tracker | As talent, I want to see where each application stands, so that I am never left guessing. |
| Messaging | As talent or an NGO, I want to message about an application, so that we can arrange interviews and answer questions. |
| Alerts and notifications | As talent, I want email alerts for saved searches, so that I hear about new roles first. |
| Admin and moderation | As an admin, I want a verification queue, reports and suspensions, so that scams never reach users. |
| Privacy controls | As a user, I want to control my visibility and export or delete my data, so that I can trust the platform. |

### Phase 2

| Feature | User story |
| :-- | :-- |
| Freelance projects and proposals | As an NGO, I want to post a fixed-budget project and compare proposals, so that I can hire for short work. |
| Contracts and milestones | As an NGO, I want to fund a milestone and release it when I approve the work, so that both sides are protected. |
| Payouts | As a freelancer, I want released milestones paid to my bank or UPI with a receipt. |
| Reviews | As either side, I want to review a finished engagement, so that good work and good NGOs stand out. |
| Impact Ledger | As a volunteer, I want to log hours for the NGO to approve, so that I earn a certificate I can share. |
| Thread Match | As talent, I want suggested roles with reasons; as an NGO, I want applicants ranked by fit. |
| Talent search and invites | As an NGO, I want to find people and invite them to apply. |
| Real-time chat and notification centre | As a user, I want instant messages, read receipts and attachments. |
| WhatsApp alerts | As talent on a budget phone, I want alerts on WhatsApp, so that I do not miss deadlines. |
| Hindi interface | As a Hindi speaker, I want to use HireNGO in my language. |
| NGO analytics | As an NGO admin, I want funnel and time-to-hire figures, so that I can improve how we hire. |
| Installable web app | As talent, I want to install HireNGO and see saved roles offline. |

### Phase 3 (innovation)

| Feature | User story |
| :-- | :-- |
| Weaves | As an NGO, I want a ready-made team for a four-week sprint with a shared workspace, so that I can deliver a whole project. |
| Skill verification | As talent, I want skills confirmed by short assessments, portfolio review and NGO endorsements, so that I stand out with proof. |
| Writing helpers | As a recruiter, I want suggested role descriptions and interview questions, always reviewed by a person before use. |
| Impact loom profile | As talent, I want my profile to grow a woven cloth of my contributions by cause. Rewarding but tasteful. |
| Interview scheduling | As both sides, we want time slots from our calendars with a video link. |
| CSR Bridge | As a CSR manager, I want to run employee volunteering against verified NGO needs. Needs a decision on company accounts. |

---

## 6. Architecture

### Stack

| Layer | Choice | Why |
| :-- | :-- | :-- |
| Frontend | React 18, Vite, Tailwind CSS v4, React Router 7 (already in place). Add TanStack Query for server data and React Hook Form with Zod for forms. | Fast and already built. Zod rules can be shared with the API. |
| API | Node 20 and Express 5 as a modular monolith: one codebase and deployment, split into modules. Zod validation, structured logging, versioned `/api/v1`. | Simplest for one developer; modules can be split out later. |
| Database | MongoDB Atlas with Atlas Search (typo-tolerant text, facets) and, in Phase 2, Atlas Vector Search. Transactions for anything involving money. | Flexible profiles; search and matching without new infrastructure. |
| Cache and jobs | Redis with BullMQ (emails, alerts, closing expired roles, file scans) | Rate limits, caching and background work |
| Auth | A proven auth library; sessions in secure httpOnly cookies; Google sign-in; two-factor sign-in for platform admins | Never hand-roll password storage or sessions |
| Files | Cloudflare R2 or Amazon S3, private, with signed upload and download links; local disk in development behind the same interface | CVs and NGO documents are sensitive |
| Payments (Phase 2) | Razorpay Orders and Route (hold and release transfers to linked accounts), UPI; test mode until launch | India-first and built for marketplaces |
| Real-time (Phase 2) | Socket.IO with a Redis adapter; polling in the MVP | Chat and live notifications |
| Email | Resend or Amazon SES, templates in React Email; a local mail catcher in development. The demo sends through Brevo until there is a domain ([decision 0003](decisions/0003-email-provider.md)) | Transactional email and alert digests |
| Hosting (demo) | One Render web service that serves the app and the API ([decision 0002](decisions/0002-demo-hosting.md)); Atlas M0; Upstash Redis when background jobs arrive | Free tiers are enough for a demo, and one address keeps the session cookie first-party |
| Quality | Vitest, Supertest, Playwright, axe-core, GitHub Actions, Sentry | Catch problems before users do |

### Shape of the system

```text
Browser ─► CDN ─► Web app (React single-page app)
              └─► API (Express, stateless) ─► MongoDB Atlas (data, Search, Vector Search)
                       │                    ├─► Redis (cache, rate limits, job queue)
                       │                    └─► Object storage (signed links only)
                       └─► Worker (BullMQ): emails, alerts, role expiry, file scans
Incoming webhooks (Phase 2): Razorpay
```

Modules: identity, talent, organizations, opportunities, applications, messaging, notifications, trust and safety, admin. Phase 2 adds engagements, payments and impact.

### Main data models

| Entity | Key fields | Relationships |
| :-- | :-- | :-- |
| User | email, name, account type, admin role, status, consents | 1–1 TalentProfile or 1 Membership |
| TalentProfile | headline, skills, causes, languages, location, availability, intents, experience, CV file, visibility | 1–N Application |
| Organization (today's `Ngo`) | name, slug, legal type, registration IDs, verification, causes, location | 1–N Membership, Opportunity |
| Membership | organization, user, role | joins User and Organization |
| Opportunity (today's `Job`) | type (job or volunteer), content, skills, work mode, location, pay, screening questions, status, deadline | 1–N Application |
| Application | answers, cover note, profile snapshot, stage and history; private notes kept in their own collection | N–1 Opportunity and TalentProfile; 1 Conversation |
| Conversation, Message | participants, application, body, attachments, read state | about one Application |
| Supporting | SavedOpportunity, SavedSearch, Notification, Report, AuditLog, File, Invite, lists of causes, skills and places | — |
| Phase 2 | Engagement, Milestone, Payment, LedgerEntry, Payout, Review, ImpactEntry, Certificate | Engagement is created when someone is hired for a project |

Field-level detail is in the [MVP spec](MVP_SPEC.md#7-data-model).

### API groups

Auth, me, talent, organizations and invites, verification, opportunities, applications, conversations and messages, saved items and alerts, notifications, reports, files, lists (causes, skills, places), admin. Phase 2 adds engagements, milestones, payments, reviews, impact and recommendations. Every endpoint for the MVP is listed in the [MVP spec](MVP_SPEC.md#8-api).

### Security

- Every request checks both the role and ownership of the resource; organization data is visible only to its members.
- Zod validation on all input; MongoDB operators blocked in user input.
- Rate limits on sign-in, sign-up, apply, messages and reports.
- Helmet with a strict Content Security Policy, a CORS allowlist, SameSite cookies and CSRF protection.
- Uploads: type and size checks, a virus scan, private storage, short-lived links.
- An audit log for admin actions and every change of permission.
- Payments (Phase 2): card data never touches our servers, webhook signatures are verified, each payment step can be retried safely, and a ledger records every movement.
- Scam rules flag roles that ask for fees or payment off the platform.
- Designed for India's Digital Personal Data Protection Act 2023: consent records, data export and deletion, limited retention.

### Scaling later

The API holds no state, so it can run on several instances behind a load balancer. Heavy work runs in the worker. Indexes and search indexes keep reads fast, and hot data (facet counts, home stats) is cached. Search or notifications move to their own services only if traffic calls for it.

---

## 7. Visual and UX direction

**Concept:** keep "The Thread". Marketing pages are the cloth; the app is the **workroom**: calmer and denser, with thread motifs as meaningful accents rather than decoration.

| Colour role | Day | Night | Use |
| :-- | :-- | :-- | :-- |
| Background | khadi `#f6f1e7` | indigo night `#0f1230` | Pages |
| Surface | `#fffdf8` | `#171b45` | Cards, panels, tables |
| Ink | `#1b1f4b` | `#efe8d8` | Text |
| Marigold | `#f2a20c`, text `#8a5300` | `#f5b335` | Primary actions, focus, highlights |
| Leaf | `#2f6a3d` | `#6fbf80` | Success, verified, hired |
| Madder | `#b23a2b` | `#e0614f` | Errors, closing soon |
| Stage colours (new) | seven colours checked for AA contrast | same | Pipeline stages, always with an icon and label |
| Cause dyes | eight colours in `categories.js` | same | Causes and charts |

- **Type:** Fraunces for page titles and marketing only; Manrope for the interface, with tabular figures for numbers and money; Noto Sans Devanagari when Hindi arrives, since Manrope has no Devanagari.
- **Layout:** a collapsible left rail and a top bar with search in the app; narrow forms and full-width pipelines; a bottom tab bar on phones (Home, Search, Applications, Messages, Profile); tables turn into cards below 768px.
- **Micro-interactions** (200ms or less in the app, instant with reduced motion): a knot ties when you apply; a dragged pipeline card trails a thread; profile completeness fills a small loom; saving a role stitches the bookmark shut; loading skeletons shimmer like a weave.
- **Themes:** keep the indigo-dip switch and save the choice per account.
- **Accessibility:** WCAG 2.2 AA. Everything works by keyboard, including a "Move to…" menu instead of dragging. Forms show an error summary and inline errors. Live regions announce results. Status never relies on colour alone. Touch targets are at least 44px.
- **Responsive and performance:** talent flows are designed for a 360px Android phone on 4G first; NGO pages are desktop-first but usable at 768 and 360. Largest content in under 2.5 seconds; first JavaScript bundle under 170 KB gzipped; 3D scenes off on slow connections.

---

## 8. Roadmap

One developer, full-time. Part-time work roughly doubles each phase.

| Phase | Weeks | Scope | Done when |
| :-- | :-- | :-- | :-- |
| 0. Foundations | 1–2 | Data model and API contract, app shell UI kit, CI with tests, Sentry, demo deployment, auth library trial | The main branch deploys to the demo site |
| 1. Identity and profiles | 3–5 | Sign-up and sign-in, onboarding, talent profile and CV, organizations, team invites, verification upload | A person and an NGO can each finish onboarding |
| 2. Opportunities and search | 6–7 | Posting wizard, scam checks, Atlas Search, NGO directory and profiles, `Job` becomes `Opportunity` | A verified NGO's role appears in search |
| 3. Applications and messaging | 8–10 | Applying, pipeline, tracker, messaging, email notifications, saved searches and alerts | One complete hire on the demo site |
| 4. Admin and trust | 11–12 | Admin area, verification queue, reports, audit log, data export and deletion | An admin can verify an NGO and remove a scam |
| 5. Polish and demo | 13 | Accessibility and performance pass, demo data and accounts, walkthrough | **MVP demo ready** |
| 6. Projects and impact | 14–21 | Proposals, contracts, milestones with Razorpay test mode, reviews, Impact Ledger, Thread Match, real-time chat | A test milestone is funded and released |
| 7. Innovation | 22+ | Weaves, skill verification, writing helpers, CSR Bridge | One showcase feature delivered |

---

## 9. Go-live checklist

For when the company decides to launch publicly (about two to three weeks):

- Domain, production environment and backups with point-in-time restore
- Security review and dependency audit; secrets in a secret manager
- Legal review of Terms and Privacy; a grievance officer and breach process under the DPDP Act
- Razorpay live activation, KYC for payouts, and a chartered accountant's view on GST and TDS
- Background-check partner for roles that work with children
- Server rendering or pre-rendering for role and NGO pages, sitemap and structured data
- Real email domain with SPF, DKIM and DMARC; WhatsApp Business setup if wanted
- Closed beta with 5 to 10 NGOs, then public launch

---

## 10. Open items

- A demo or review date from the company, so phases can be sized to it.
- Whether CSR teams should ever post (needs a company account type).
- ~~Which auth library to use.~~ Decided: Better Auth ([decision 0001](decisions/0001-auth-library.md)).
- ~~Whether the hosted demo should send real emails or only to a test inbox.~~ Decided: real emails through Brevo ([decision 0003](decisions/0003-email-provider.md)).
