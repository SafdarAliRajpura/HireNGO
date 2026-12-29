# Routes and API

Every page of the web app and every endpoint of the API, with their parameters, responses and error codes. For setup, see the [README](../README.md).

## Client

| Path | Page |
| :-- | :-- |
| `/` | Home: hero, partner ribbon, impact metrics, How it works |
| `/#search`, `/#partners`, `/#how-it-works` | Sections of the home page, used by the navbar, footer and buttons |
| `/jobs` | Jobs and volunteering: every open role, internships and fellowships included. Search, filter by cause, UN goal (SDG), state, city, type (paid, volunteer, internship or fellowship), commitment and work mode, sort (newest first, or closing soon) and page through open roles. The filters sit in a sidebar beside the results; on phones and tablets a "Filters" button, showing how many are on, opens them above the results. Once a state is picked, the city filter offers only its cities. Filters live in the URL, e.g. `/jobs?q=teacher&city=Pune&type=volunteer` `/jobs?state=Maharashtra&commitment=part-time` or `/jobs?sdg=4`; several causes repeat `category`, e.g. `/jobs?category=education&category=healthcare`. Each card has a bookmark that saves the role for job seekers and volunteers; visitors are sent to log in first and come back, and NGO and staff accounts see none |
| `/jobs/:slug` | One role: the full description, an "Apply now" panel (until applying on HireNGO arrives, "Apply now" shows how to apply by email: the role's apply address with a copy button, the subject, what to include, and links that start the email in Gmail, Outlook or the device's email app) with "Save role" for job seekers and volunteers (on a closed role only while it is saved, to unsave it) and buttons to share the role (copy link, WhatsApp, LinkedIn, X, email, and the device's own share sheet where the browser has one), the NGO (with "See their profile" when it is in the NGO directory) and more roles in the same cause. A closed role's page stays for 90 days after it closed, with a "This role has closed" notice under the title that says how and when it closed and leads to the similar open roles; after that the address shows the 404 page |
| `/internships` | Internships: the same search and filters as `/jobs` without the type, plus stipend (paid, unpaid, ₹5,000+, ₹10,000+ or ₹20,000+ a month), academic credit and length (up to 1 month, 1 to 3, 3 to 6 or 6 to 12 months). The state and city filters offer only places with open internships. Each card shows the stipend, the length and the academic credit. Filters live in the URL, e.g. `/internships?stipend=10000&credit=yes&duration=1-3` |
| `/internships/:slug` | One internship, as `/jobs/:slug` shows a role, with its stipend, length and academic credit in the apply card and among the facts, and more internships in the same cause. Cards, share links and the "How to apply" email link here; `/jobs/:slug` still opens an internship too |
| `/fellowships` | Fellowships: a short "What's a fellowship?" (a paid programme of 6 to 24 months for a cohort that starts together, with a link to internships for something shorter), then the same search and filters as `/jobs` without the type, plus stipend (₹15,000+, ₹20,000+ or ₹30,000+ a month), length (6 to 12, 13 to 18 or 19 to 24 months), cohort start (within 3 or 6 months) and who can apply. The state and city filters offer only places with open fellowships. Each card shows the stipend, the length and when the cohort starts. Filters live in the URL, e.g. `/fellowships?stipend=20000&duration=6-12&openTo=graduates` |
| `/fellowships/:slug` | One fellowship, as `/jobs/:slug` shows a role, with its stipend, length and cohort start in the apply card and among the facts, a "Who can apply" section, and more fellowships in the same cause. Cards, share links and the "How to apply" email link here |
| `/ngos` | NGO directory: every verified NGO from A to Z, with search, filters for cause, UN goal (SDG) and state, and pages. Filters live in the URL, e.g. `/ngos?q=pune&category=education&state=Maharashtra` or `/ngos?sdg=13`; the state filter also finds NGOs that work there |
| `/ngos/:slug` | One NGO's public profile: logo, mission, about, impact figures, causes, the UN goals it works towards, the states it works in, what HireNGO checked (with its badges), website and social pages, and its open roles. An NGO that is not verified, or is suspended or closed, gets a "This NGO is not listed" page |
| `/about` | About Us, "The Weave" |
| `/faq` | The FAQ: questions in three groups (`?for=everyone`, `talent` or `ngo`; General opens first), a search across all of them (`?q=`) that marks the words it found, and an accordion of answers. `/faq#slug` opens that question in its group and scrolls to it, and each answer has a button that copies that link. "Still stuck?" ends the page with a link to Contact us |
| `/contact` | Contact us: name, email, a topic (`?topic=safety` or another picks one) and the message, with a hint on what to send for a safety concern. Signed in, the name and email start filled in. Sending shows a reference to quote and says a confirmation email is on its way. Beside the form: links to the FAQ, the team's email address and when to expect a reply |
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
| `/org/*` | NGO workroom: overview, opportunities, messages, organization profile, verification, team, settings. The overview has the organization card (logo, name, place, causes and where verification stands, with a link to finish it). The organization profile (`/org/profile`) edits the public profile one card at a time beside a live preview of how job seekers will see it; recruiters can read it but not change it. Once the NGO is verified it links to the public profile at `/ngos/:slug`. Verification (`/org/verification`) shows where the review stands, with the reviewer's reason and note after a send-back, and lets owners and admins fix the details and send them again; once verified it lists the badges. Team (`/org/team`) lists the members with their roles: owners and admins invite people by email as Admin or Recruiter, send an invite again or withdraw it, change roles and remove members, and the owner hands over ownership or closes the organization for good after typing its name. Anyone but the owner can leave; recruiters only see the list. Opportunities (`/org/opportunities`) lists the NGO's roles with a filter for each status and its count (`?status=draft`, `?page=2`): any member can pause an open role, resume a paused one before its deadline, close an open or paused one (filled, or another reason), delete a draft, or duplicate a role into a new draft; closing and deleting ask first. "Post a role" (`/org/opportunities/new`) opens the posting wizard: Basics (paid job, volunteer role, internship or fellowship, title, cause, up to three UN goals, summary), Details (description, responsibilities, requirements, skills, benefits), Logistics (place, commitment and hours, openings, closing date, pay for a paid job, an internship's stipend, length and academic credit, or a fellowship's stipend, length, cohort start and who can apply, whether a CV is needed and the apply email), up to five screening questions, and a Preview of the role's page. The draft is made once it has a title and saves as it is written; "Edit" opens a draft, open or paused role in the same wizard, where changes to a live role save with "Save changes". Publishing needs a verified organization (the Preview says why otherwise), and a role that passes the checks goes live on `/jobs` and the NGO's profile at once. A role the scam checks match goes to HireNGO's team instead, as does a change to a live role that adds a match: the roles page shows it as in review with a reminder of the rules, which the Preview also lists. A role sent back returns to the drafts with the reason, and the wizard shows the team's note above the form; a removed role shows the reason on the roles page and has no public page. Settings is described below. The other pages are placeholders |
| `/admin/*` | Staff workroom: dashboard, verifications, roles in review, messages, reports, users, organizations, lists, FAQ, audit log, settings. Accounts that are not staff are sent to their own home |
| `/admin/verifications` | The review queue in three tabs: waiting (oldest first, flagged once it has waited over two working days), verified and not approved. Each NGO shows its place, document count and anything the automatic checks noticed |
| `/admin/verifications/:id` | One NGO's review: registration details and documents, automatic checks, the organization, earlier decisions, and the decision itself. Moderators approve (choosing badges the NGO sent certificates for) or send back with a reason and a note; a verified NGO can have its verification revoked the same way. Support staff can read but not decide |
| `/admin/opportunities` | Roles the scam checks held back, in four tabs (`?queue=`): waiting (oldest first, flagged once it has waited over a working day), approved, sent back and removed. Each role shows its NGO, when it was held back or decided, whether it was a change to a live role, and the rules it matched |
| `/admin/opportunities/:id` | One role's review: what the checks found and where, the role with every match marked, its organization and author, its history, and the decision. Moderators approve (the role opens, or is paused again if it was paused when changed), send it back to the NGO's drafts, or remove it, the last two with a reason and a note; an open or paused role can be removed the same way. Support staff can read but not decide |
| `/admin/contact` | Contact us messages in two tabs (`?status=`): new (oldest first, flagged once one has waited over two working days) and handled (latest first). Each shows the sender, topic, reference, when it arrived and the message, with "Reply by email" (the reference in the subject) and "Mark handled" or "Move back to new". The message folds out of the list with a note that can undo it. Safety concerns are marked in red |
| `/admin/faq` | The FAQ's questions, a tab for each group with how many it holds (`?for=`): move a question up or down, edit it, hide it from the page or show it again, and add new ones. Hidden questions stay in the list, marked as hidden, and focus returns to the question each change touched |
| `/app/settings`, `/org/settings`, `/admin/settings` | Account settings, the same in each area (and under Settings in the account menu): change the name, see the email address, change the password (the current one, a new one, and whether to sign out the other devices; an account made with Google gets a link by email to set one instead), see every device signed in with its browser and system and sign out any other one, and "Sign out everywhere", which asks first and ends this session too. Downloading or deleting your data is not built yet, so the page says to write in |
| `/dev/forms` | The form kit in every state. Development only; production builds leave it out |
| any other path | A "loose thread" 404 page |

Every page except Home is lazy-loaded. The three.js scenes load in chunks of their own once the browser is idle, so they never block the first paint.

## API

The API is versioned: everything lives under `/api/v1`, except the health check, which stays at `/api/health` for hosting probes. In development the base URL is `http://localhost:5000/api/v1` (or `/api/v1` from the client, through the proxy).

| Method | Endpoint | Description |
| :-- | :-- | :-- |
| `GET` | `/api/health` | Service and database status |
| `GET` | `/api/v1/opportunities` | Open roles, newest first, with search, filters and pages |
| `GET` | `/api/v1/opportunities/states` | `{ states }`: the states and union territories that have open roles, A to Z, for the listing's state filter; `?type=internship` gives only those with open internships, and `?type=fellowship` those with open fellowships |
| `GET` | `/api/v1/opportunities/cities` | `{ cities }`: the cities that have open roles, A to Z, for the listing's city filter; `?state=Maharashtra` gives one state's and `?type=internship` or `?type=fellowship` only those with open roles of that type |
| `GET` | `/api/v1/opportunities/:slug` | One role with its NGO, plus up to three open roles in the same cause. A closed role shows, with `status: "closed"`, `closedAt` and `closedReason`, for 90 days after it closed |
| `GET` | `/api/v1/internships` | Open internships, newest first, with the listing's search, filters and pages and three filters of their own (below) |
| `GET` | `/api/v1/internships/:slug` | One internship, as `/opportunities/:slug` gives a role, with up to three open internships in the same cause. Any other role answers `404` |
| `GET` | `/api/v1/fellowships` | Open fellowships, newest first, with the listing's search, filters and pages and four filters of their own (below) |
| `GET` | `/api/v1/fellowships/:slug` | One fellowship, as `/opportunities/:slug` gives a role, with up to three open fellowships in the same cause. Any other role answers `404` |
| `GET` | `/api/v1/ngos` | Public. Verified, active NGOs by name, with search, filters and pages |
| `GET` | `/api/v1/ngos/:slug` | Public. One NGO's profile and its open roles, newest first. `404 NGO_NOT_FOUND` unless it is verified and active |
| `GET` | `/api/v1/ngos/:slug/logo` | Public. Redirects to a five-minute link to a listed NGO's logo, or `404` |
| `GET` | `/api/v1/faqs` | Public. The questions on show: `{ items }`, each with `slug`, `audience` (`everyone`, `talent` or `ngo`), `question` and `answer` (plain text; a blank line starts a paragraph), by group and in the order staff set. `?audience=` keeps one group |
| `POST` | `/api/v1/contact` | Public. `{ name, email, topic, message }` from Contact us: the name is 2 to 80 characters, `topic` one of `general`, `roles`, `ngo`, `account`, `safety`, `partnership` and `feedback`, and the message 20 to 3,000. Returns `201 { received: true, reference }`, then emails the sender a confirmation and, when `CONTACT_INBOX` is set, the team a copy whose replies go to the sender. At most 5 messages an hour per IP address (`429 RATE_LIMITED`); refused ones do not count |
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
| `POST` | `/api/v1/orgs/:orgId/opportunities` | Any member. Creates a draft. Only `title` is needed; every other field is optional and checked only for its shape and length. `sdgs` (up to three UN goal numbers) starts as the organization's first three unless it is sent; publishing needs at least one. An internship sends `internship`: `{ paid, stipend, credit, credits, duration, durationUnit }`, and publishing needs `paid`, the `stipend` when paid, and the `duration`. A fellowship sends `fellowship`: `{ stipend, months, startDate, openTo }` (6 to 24 months, the cohort's first day as `2027-07-01`, and who can apply from `students`, `graduates`, `postgraduates` and `professionals`), and publishing needs all four, with the cohort starting on or after the closing date and within a year from today. `201` |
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
| `GET` | `/api/v1/admin/faqs` | Staff only. `{ items }`: every question in the page's order, hidden ones too, each with `id`, `visible` and `updatedAt` as well |
| `POST` | `/api/v1/admin/faqs` | Staff only. `{ audience, question, answer }`: adds a question at the end of its group, with an address made from its words (`what-is-hirengo`, or `what-is-hirengo-2` when that is taken). The question is 10 to 160 characters and the answer 20 to 2,000; a group holds at most 50, counting hidden ones (`409 FAQ_GROUP_FULL`). Returns `201 { faq, items }` |
| `PATCH` | `/api/v1/admin/faqs/:id` | Staff only. Any of `audience`, `question`, `answer` and `visible`. A question moved to another group goes to its end, and its address never changes, so links to it keep working. Returns `{ faq, items }` |
| `POST` | `/api/v1/admin/faqs/:id/move` | Staff only. `{ "direction": "up" }` or `"down"`: swaps the question with its neighbour in its group, hidden ones included. The first going up or the last going down stays put. Returns `{ items }` |
| `GET` | `/api/v1/admin/contact` | Staff only. `?status=new` (the default) or `handled`, and `?page=`: `{ items, total, page, pages, limit, counts }`, 20 a page, with the size of both queues. Each message has `id`, `reference`, `name`, `email`, `topic`, `message`, `status`, `createdAt`, `handledAt` and `handledBy { name }` |
| `PATCH` | `/api/v1/admin/contact/:id` | Staff only. `{ "status": "handled" }` or `"new"`: marks the message handled or moves it back, saved with an audit entry. Returns `{ message, counts }`; a message already in that state is left as it is |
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
| `sdg` | One UN Sustainable Development Goal, by number from 1 to 17: `sdg=4` finds roles working towards Quality Education | any goal |
| `state` | One state or union territory, written as in the list of states: `state=Tamil%20Nadu`. Remote roles with no place are left out | any state |
| `city` | One city, the whole name in any case: `city=pune` finds roles in Pune. Up to 60 characters | any city |
| `type` | `job` (paid), `volunteer`, `internship` or `fellowship` | all |
| `commitment` | `full-time`, `part-time`, `contract` or `flexible` | any |
| `mode` | `on-site`, `hybrid` or `remote` | any |
| `sort` | `newest`, or `closing` for the nearest closing date first | `newest` |
| `page` | 1 to 1000 | `1` |
| `limit` | 1 to 48 | `12` |

```json
{
  "items": [{ "title": "Mathematics Teaching Fellow", "slug": "mathematics-teaching-fellow-vidya-deep", "organization": { "name": "Vidya Deep Collective", "verified": true }, "publishedAt": "2026-12-20T10:00:00.000Z", "...": "..." }],
  "total": 32,
  "page": 1,
  "pages": 3,
  "limit": 12
}
```

`GET /api/v1/internships` takes the same parameters except `type`, and these, all optional. Each internship carries `internship`, its terms: `{ paid, stipend, credit, credits, duration, durationUnit, months }`.

| Parameter | Values | Default |
| :-- | :-- | :-- |
| `stipend` | `paid`, `unpaid`, or the least monthly stipend in whole rupees: `stipend=10000` | any |
| `credit` | `yes`: only internships that offer academic credit | any |
| `duration` | The length in months: `up-to-1`, `1-3`, `3-6` or `6-12`. A length in weeks counts as its months, so 6 weeks is in `1-3` | any |

`GET /api/v1/fellowships` takes the same parameters except `type`, and these, all optional. Each fellowship carries `fellowship`, its terms: `{ stipend, months, startDate, openTo }`.

| Parameter | Values | Default |
| :-- | :-- | :-- |
| `stipend` | The least monthly stipend in whole rupees: `stipend=20000` | any |
| `duration` | The length in months: `6-12`, `13-18` or `19-24` | any |
| `starts` | `3` or `6`: the cohort starts within that many months from today | any time |
| `openTo` | Who can apply: `students` (final-year), `graduates`, `postgraduates` or `professionals` | anyone |

An unknown parameter or value returns `400 VALIDATION_FAILED`, with a message for each field; an unknown cause lists the allowed ones. `GET /api/v1/opportunities/:slug` returns `{ "opportunity": { ... }, "related": [ ... ] }`, or `404 NOT_FOUND` when there is no such role. It shows a role while it is listed and, once published, after it closes; drafts, roles in review and roles of a suspended NGO answer `404`. The role carries `sdgs`, the UN goals it works towards by number, and `applyEmail`, where "Apply now" sends people until applying on HireNGO arrives; the NGO's own contact details never leave the server. Its `organization.profile` is `true` when the NGO has a public profile at `/ngos/:slug`.

`GET /api/v1/ngos` lists the NGOs whose verification is approved and that are neither suspended nor closed, by name. Its query parameters are all optional.

| Parameter | Values | Default |
| :-- | :-- | :-- |
| `q` | Search words. Each word must match the start of a word in the name, mission, description, city or state, so `forest bengaluru` finds an environment NGO in Bengaluru | none |
| `category` | A cause id, as for jobs. Repeat it for several causes; an NGO matches when it works on any of them | all causes |
| `sdg` | A UN goal number from 1 to 17, as for jobs | any goal |
| `state` | A state or union territory of India, e.g. `Odisha`. Matches the state the NGO is based in or any state it works in | anywhere |
| `page` | 1 to 1000 | `1` |
| `limit` | 1 to 48 | `12` |

Each NGO has `slug`, `name`, `city`, `state`, `causes`, `sdgs`, `mission`, `description`, `badges`, `logoUrl` and `openRoles`, in the same `{ items, total, page, pages, limit }` shape as the jobs listing. `GET /api/v1/ngos/:slug` returns `{ "ngo": { ... }, "roles": [ ... ] }`: the profile adds `legalType`, `foundedYear`, `impact`, `statesServed`, `website` and `social`, and never the contact details, verification details or documents.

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

### Organizations and files

`POST /api/v1/orgs` takes the organization step's fields and needs a confirmed NGO account; the richer profile (mission, impact, states served, social pages) may be added then or later. `PATCH` takes any of the fields. The other routes are for the organization's members, and only owners and admins may change anything: a recruiter gets `403 FORBIDDEN`, and a suspended organization `403 ORGANIZATION_NOT_ACTIVE`.

| Field | Values |
| :-- | :-- |
| `name` | 2 to 120 characters. The organization's address (its slug) is made from it once and kept |
| `legalType` | `trust`, `society` or `section8` |
| `causes` | One to four cause ids |
| `sdgs` | Optional when it is made. One to five UN goal numbers (1 to 17), stored without repeats, lowest first. A new organization without any starts with the goals its causes work towards: Education 4; Healthcare 3; Environment 13 and 15; Women Empowerment 5 and 8; Child Welfare 16, 3 and 2; Disaster Relief 11 and 13; Animal Welfare 15; Rural Development 1, 2 and 8 |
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

### Sign-in

Sign-in is handled by [Better Auth](https://www.better-auth.com/) under `/api/v1/auth`; [decision 0001](decisions/0001-auth-library.md) explains the choice and what is still to build. The main routes:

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

### Errors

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

### Every response

- An `X-Request-Id` header, which also appears on the matching log line.
- Security headers from helmet.
- A limit of 300 requests a minute per IP address on `/api/v1`, with `RateLimit` headers. `POST /api/v1/contact` also allows only 5 messages an hour.
