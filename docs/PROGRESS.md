# Progress log

What has been built so far, week by week and phase by phase. The plan behind it is in the [product plan](PRODUCT_PLAN.md) and the [MVP spec](MVP_SPEC.md).

## Week 1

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

### Placeholders to replace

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

## Phases

**Phase 0: foundations** (done)

- [x] Versioned API at `/api/v1` with one error format (`message`, `code`, `fields`)
- [x] Request validation with Zod
- [x] Security headers, rate limits, request ids and structured logs
- [x] Tests: Vitest on the client and server, with API tests against an in-memory MongoDB
- [x] CI on GitHub Actions: lint, tests and build
- [x] Error tracking with Sentry for the server and the browser, on when a DSN is set
- [x] Trial of an auth library for sign-up and sign-in: Better Auth, with 21 tests ([decision 0001](decisions/0001-auth-library.md))
- [x] App shell and form components for the signed-in areas: a top bar, a side rail that folds to icons, a phone tab bar with a "More" sheet, a login page, route guards for each account type and demo accounts in the seed
- [x] Demo deployment on Render, live at [hirengo.onrender.com](https://hirengo.onrender.com) ([Deploy the demo](DEPLOYMENT.md))

**Phase 1: identity and profiles** (in progress)

- [x] Sign-up for job seekers, volunteers and NGOs: email confirmation, "Check your email", password reset, a breached-password check and stored consents
- [x] Email through Brevo ([decision 0003](decisions/0003-email-provider.md))
- [x] Log in and sign up in the navbar, and the signed-in account there
- [x] "Continue with Google" on the sign-up and log-in pages, when it is set up. A new Google account chooses job seeker or NGO on `/welcome`, with the 18+ and Terms boxes
- [x] Talent onboarding: four skippable steps (intent, causes, skills, availability) behind the confirmation link, saved to the talent profile with its completeness score
- [x] Origin check on the API's own write routes
- [x] NGO onboarding: the organization with its logo, verification details and documents sent for review, and a look at posting the first role, behind the confirmation link. The NGO home shows the organization and where its verification stands
- [x] File storage on Backblaze B2, with private files and five-minute links ([decision 0004](decisions/0004-file-storage.md))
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
- [x] Week 2, step 1: the UN Sustainable Development Goals (SDGs). NGOs pick 1 to 5 in the profile editor, starting from the goals their causes work towards, and each role picks up to 3 in the posting wizard, starting from its NGO's. They show as numbered chips in each goal's colour on role and NGO cards and pages, and `/jobs` and `/ngos` filter by one (`?sdg=4`). NGOs and roles from before get their causes' goals when the server starts
- [x] Week 2, step 2: internships. An internship is now a kind of role, posted with the same wizard, which asks for the stipend (or unpaid), the length in weeks or months and whether it earns academic credit. `/internships` lists them with stipend, credit and length filters as well as the usual ones, from `GET /api/v1/internships`, and each has its page at `/internships/:slug`. The "Internship" commitment went; roles posted with it become internships when the server starts. Four sample internships were added (28 sample roles)
- [x] Week 2, step 3: fellowships. A fellowship is a kind of role too: the wizard asks for the monthly stipend, the length (6 to 24 months), the day the cohort starts (on or after the closing date, within a year) and who can apply (final-year students, graduates, postgraduates, working professionals). `/fellowships` opens with a short "What's a fellowship?" and lists them with stipend, length, cohort start and who-can-apply filters, from `GET /api/v1/fellowships`, and each has its page at `/fellowships/:slug` with a "Who can apply" section. Four sample fellowships were added (32 sample roles)
- [x] Week 2, step 4: the FAQ. Questions live in the database in three groups (general, job seekers and NGOs), from `GET /api/v1/faqs`. `/faq` shows them in tabs, with a search across all of them, an accordion of answers, a link to every question (`/faq#slug`) and "Still stuck?" with a way to write to us. Staff add, edit, reorder and hide them at `/admin/faq`, each change in the audit log. `npm run seed` adds 15 starter questions while there are none
- [x] Week 2, step 5: Contact Us. `/contact` takes a name, email, topic and message (`POST /api/v1/contact`), checked on both sides, with a hidden field that catches bots and at most 5 messages an hour per IP address. The sender gets a reference and a confirmation email, and the team a copy at `CONTACT_INBOX` that they can reply to directly. Staff read the messages at `/admin/contact`, reply by email and mark them handled, each change in the audit log. Messages are deleted after 12 months, as the Privacy Policy now says, and the FAQ's "Still stuck?" links here
- [x] Week 2, step 6: the links. The navbar now reads Home, Jobs, Internships, Fellowships, NGOs and About Us; "How it works" and "For NGOs" stay in the footer, which also gained Internships, Fellowships and FAQ, and its Contact link opens `/contact` instead of an email. Every Week 2 page was checked at 360, 768 and 1280 px in both themes

Later in the plan:

- [x] The NGO profile editor at `/org/profile`: mission, impact figures, causes and states, website and social pages, the logo and the staff contact, each saved on its own beside a live preview
- [x] Public NGO profiles at `/ngos/:slug` and the NGO directory at `/ngos`: verified NGOs only, with search, cause and state filters, what HireNGO checked, impact figures and open roles, linked from each role's page and, once verified, from the profile editor
- [x] Opportunity posting for NGOs ("Post a Job" leads to NGO sign-up, or to the posting wizard once signed in)
- [ ] Applying on the site instead of by email
- [ ] Newsletter endpoint
