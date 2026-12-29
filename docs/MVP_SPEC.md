# HireNGO MVP spec

> **Status:** draft for the first release. Last updated 17 December 2026.
> **Read with:** the [product plan](PRODUCT_PLAN.md), which covers the reasons, the later phases and the roadmap.

The MVP is done when three journeys work end to end on the hosted demo:

- **A.** A person finds a role and applies.
- **B.** An NGO posts a role and hires.
- **C.** An admin keeps the platform safe.

This spec fixes the screens, rules, data and API for those journeys, so they can be built in order and tested against clear criteria.

## Contents

1. [Scope](#1-scope)
2. [Accounts, roles and statuses](#2-accounts-roles-and-statuses)
3. [Journey A: a person finds a role and applies](#3-journey-a-a-person-finds-a-role-and-applies)
4. [Journey B: an NGO posts a role and hires](#4-journey-b-an-ngo-posts-a-role-and-hires)
5. [Journey C: an admin keeps the platform safe](#5-journey-c-an-admin-keeps-the-platform-safe)
6. [Supporting flows and rules](#6-supporting-flows-and-rules)
7. [Data model](#7-data-model)
8. [API](#8-api)
9. [Notifications](#9-notifications)
10. [Non-functional requirements](#10-non-functional-requirements)
11. [Demo data and accounts](#11-demo-data-and-accounts)
12. [Definition of done](#12-definition-of-done)
13. [Build order](#13-build-order)

---

## 1. Scope

**Priorities:**
- **Must:** the demo needs it.
- **Should:** planned for the MVP; it can slip to Phase 2 without breaking a journey.
- **Could:** only if time allows.

| Area | In the MVP | Priority |
| :-- | :-- | :-- |
| Accounts | Email and password with email verification, Google sign-in, password reset, sign out everywhere | Must |
| Talent profile | Onboarding, profile editor, CV upload, completeness meter | Must |
| Public talent profile | Opt-in page at `/talent/:handle` | Could |
| Organizations | NGO onboarding, public profile, directory | Must |
| Verification | Document upload, admin review, badges | Must |
| Ownership | One Owner per NGO, ownership transfer | Must |
| Team invites | Invite colleagues as Admin or Recruiter | Should |
| Opportunities | Posting wizard, screening questions, publish, pause, close, close at deadline | Must |
| Scam checks | Rule-based checks when a role is published or edited | Must |
| Search | Atlas Search, today's filters plus commitment, state and city | Must |
| Applying | Apply with profile, answers and a note; withdraw | Must |
| Pipeline | Stages, board and list views, private notes | Must |
| Bulk actions | Move or reject many applicants at once | Should |
| Tracker | The talent's list of applications with a timeline | Must |
| Messaging | One conversation per application, refreshed by polling | Must |
| Saved roles | Save and unsave from cards and role pages | Should |
| Saved searches and alerts | Daily or weekly email digests | Should |
| Notifications | In-app bell and email | Must |
| Reports | Report a role, an NGO or a message | Must |
| Admin | Verification queue, roles in review, reports, users and organizations, audit log | Must |
| List management | Causes, skills and cities edited by admins | Should |
| Privacy | Consent records, data export, account deletion | Must |

**Not in the MVP:** these come in later phases (see the product plan).
- Freelance projects, proposals and milestones
- Payments and payouts
- Reviews
- The Impact Ledger and certificates
- Thread Match
- Talent search and invitations to apply
- Real-time chat, attachments and read receipts
- WhatsApp alerts
- Hindi
- NGO analytics
- An installable app
- SMS sign-in
- Server rendering
- Company (CSR) accounts

### What changes on existing pages

- **`/jobs`:**
  - New filters for commitment, state and city.
  - A save button on each card.
  - "Save this search" for signed-in talent.
- **`/jobs/:slug`:**
  - The "Apply by email" panel becomes an Apply button.
  - Save, share and report buttons are added.
  - The NGO panel stops showing the email address and links to the NGO profile instead.
  - A closed role shows a "This role has closed" notice with related roles for 90 days instead of a 404.
- **Navbar:**
  - Signed out, it shows "Log in" and "Sign up".
  - Signed in, it shows the avatar menu and a notification bell.
  - The post button goes to `/for-ngos` when signed out and to `/org/opportunities/new` for NGO members.

---

## 2. Accounts, roles and statuses

### Account types

| Type | How it is made | Notes |
| :-- | :-- | :-- |
| `talent` | Sign-up: "I'm looking for work" | Job seekers and volunteers. Must confirm they are 18 or older. |
| `ngo` | Sign-up: "I represent an NGO" | Belongs to at most one organization. |
| `staff` | Only by a server script, never through sign-up | Platform admins. Two-factor sign-in is required. |

An account has one type in the MVP. Someone who needs both a talent and an NGO account uses two email addresses.

### NGO member roles

| Role | Can do |
| :-- | :-- |
| **Owner** | Everything. Exactly one per organization. Transfers ownership; closes the organization. |
| **Admin** | Everything except ownership: profile, verification, team, and all recruiting. |
| **Recruiter** | Create and manage roles, run the pipeline, write notes and messages. Can see the team but not change it. |

### Staff roles

| Role | Can do |
| :-- | :-- |
| **Super** | Everything, including staff accounts and lists |
| **Moderator** | Decide verifications, roles in review and reports; suspend users and organizations |
| **Support** | Read users, organizations and reports; resend verification and invite emails. No decisions. |

### Opportunity statuses

`draft`, `in_review`, `open`, `paused`, `closed`

| From | To | By | When |
| :-- | :-- | :-- | :-- |
| draft | open | NGO member | Publish, when the organization is verified and no scam rule matches |
| draft | in_review | system | Publish, when a scam rule matches |
| in_review | open | Moderator | Approves |
| in_review | draft | Moderator | Rejects, with a reason the NGO sees |
| open | in_review | system | An edit to the text or pay matches a scam rule |
| open | paused | NGO member | Pause: hidden from search, no new applications |
| paused | open | NGO member | Resume, if the deadline has not passed |
| open or paused | closed | NGO member | Close, with the reason `filled` or `ngo` |
| open or paused | closed | system | The deadline passes (reason `deadline`) |
| any but draft | closed | Moderator | Removes the role (reason `removed`) |

- Only drafts can be deleted.
- A closed role never reopens; the NGO duplicates it instead.
- When a moderator removes a role, its active applications move to `rejected` with the neutral message "This role is no longer available."

As built (Phase 2, step 6): the system move is an hourly job. It closes open and paused roles past their deadline with the reason `deadline`, sets `closedAt` to the deadline itself, takes them out of search, and saves an `opportunity.expire` audit entry with no actor in the same transaction. The listing already hides a role from the moment its deadline passes, so a late run (the hosted demo sleeps when nobody uses it) only delays the status change and the email.

### Application stages

| Stage | The talent sees |
| :-- | :-- |
| `submitted` | Sent |
| `shortlisted` | Shortlisted |
| `interview` | Interview |
| `offered` | Offer made |
| `hired` | Hired (jobs), Confirmed (volunteer roles) |
| `rejected` | Not selected |
| `withdrawn` | Withdrawn |

The first four stages are **active**; the last three are **final**.

**Who can move an application:**
- **NGO members:**
  - Between any active stages, forward or back.
  - From any active stage to `hired` or `rejected`.
  - From `rejected` back to the stage it came from ("Reopen"), within 30 days and while the role is not closed.
- **The talent:** from any active stage to `withdrawn`. A withdrawn application cannot be sent again for the same role.

**Records and notices:**
- Every move adds an entry to the history: from, to, who, when and an optional message.
- The talent sees the stage and the date, never who moved it.
- The talent is notified when the stage changes to shortlisted, interview, offered, hired or rejected. Moving back between active stages sends no notice.

### Verification statuses

`unsubmitted`, `pending`, `verified`, `rejected`

| From | To | By | When |
| :-- | :-- | :-- | :-- |
| unsubmitted or rejected | pending | Owner or Admin | Submits the details and documents |
| pending | verified | Moderator | Approves and sets the badges |
| pending | rejected | Moderator | Rejects, with a reason |
| verified | rejected | Moderator | Revokes, with a reason; open roles are paused and hidden |
| verified | pending | system | The NGO changes its Darpan ID or registration number |

- Only verified, active organizations appear in the directory and have a public profile.
- Members of an unverified organization can write drafts but cannot publish.

### Account and organization states

- **Users:** `active`, `suspended` (by a moderator, with a reason) or `deleted` (by the user; erased after 30 days).
- **Organizations:** `active`, `suspended` (by a moderator; profile and roles hidden at once, and members can only read) or `closed` (by the Owner).

---

## 3. Journey A: a person finds a role and applies

**Screens:** `/signup`, `/verify-email/:token`, `/onboarding/talent`, `/app`, `/app/profile`, `/jobs`, `/jobs/:slug` with the apply dialog, `/app/saved`, `/app/applications`, `/app/applications/:id`, `/app/messages`

### A1. Sign up

1. On `/signup` the person picks "I'm looking for work".
2. They continue with Google, or enter their name, email and a password.
3. They tick "I am 18 or older" and accept the Terms and Privacy Policy. Each acceptance is stored with the document's version.
4. An email sign-up gets a verification link, valid for 24 hours, and sees "Check your email". A Google sign-up is already verified.
5. The link signs them in and opens onboarding. Browsing roles needs no account, so nothing waits on the email. (Signing in only after the link keeps T-03 true; see [decision 0001](decisions/0001-auth-library.md).)

### A2. Onboarding

There are four short steps. Each can be skipped, and a thread fills along the top as they go.

1. **Intent:** Job or Volunteer. Project is shown as "coming soon" and cannot be picked.
2. **Causes:** one or more of the eight.
3. **Skills:** up to 30, picked from the skills list or typed in.
4. **Availability:** hours a week, preferred work modes, and their city and state.

When they finish they reach `/app`, which shows:
- **"Roles for you":** open roles in their causes and intents, newest first, up to six.
- **A profile card:** their completeness score and the next thing to add.

  As built: with no causes picked, "Roles for you" shows the newest open roles in every cause and asks for causes. A type filter applies only when the person wants paid roles or volunteering, not both. The next thing to add follows the checklist from `GET /me/profile` (name, causes, skills, city, headline, experience, CV), and each item opens the card of the profile editor that sets it (`/app/profile?edit=cv`, say).

### A3. Profile

- **The editor at `/app/profile`:** covers every field in [7.2](#72-talentprofiles).
- **Completeness meter:**

  | Item | Points |
  | :-- | --: |
  | Name | 10 |
  | Headline | 15 |
  | City | 10 |
  | Three or more skills | 20 |
  | At least one cause | 10 |
  | Experience or education | 15 |
  | CV | 20 |

- **CV:**
  - One current CV: a PDF of up to 5 MB.
  - Replacing it keeps the old file attached to applications already sent.
- **Visibility:**
  - **Private (default):** only NGOs they apply to see the profile.
  - **Public:** gives them a page at `/talent/:handle`. This is a Could item.

  As built: the editor has a card for each part (name and headline, about, experience, education, skills and languages, what they are looking for, time and place, CV, links). Each opens on its own and saves only its own fields through `PATCH /me/profile`, beside a preview of what NGOs will see when someone applies. The meter sits on top and its button opens the card for the next item. The name is the account's name, so changing it here changes it everywhere. Roles are saved newest first and courses latest first. The CV is sent on its own (`PUT /me/profile/cv`) and replaces the one before; until applications exist there is nothing to keep it for, so the old file is deleted. `handle` and `visibility` wait for the public page, so every profile is private for now.

### A4. Find

- `/jobs` works as it does today, with the extra filters.
- Each card and the role page have a save button. Guests are asked to log in first.
- "Save this search" opens a small dialog with a name and a frequency: daily or weekly.

As built so far: `/jobs` has its filters in a sidebar beside the results (cause, city, type and work mode); on phones and tablets a "Filters" button opens them above the results. The city filter offers the cities that have open roles. The sort sits beside the result count. Each role's page has "Apply now", which, until applying on HireNGO (A5) is built, shows how to apply by email (the role's apply address with a copy button, the subject, what to include, and links that start the email in Gmail, Outlook or the device's email app), and buttons to share the role. As built (Phase 2, step 5): each card has a bookmark and each role's page "Save role" (on a closed role only while it is saved, to unsave it). Visitors who press it are sent to log in and come back to the page; NGO and staff accounts see no button. A short notice says what happened, with a link to `/app/saved`. Saved searches wait for Phase 3. As built (Phase 2, step 6): the sidebar adds state and commitment filters. The state filter offers the states that have open roles, and once one is picked the city filter offers only that state's cities; picking another state clears the city. The sort offers "Closing soon", the nearest closing date first. A closed role's page shows for 90 days after it closed, with a "This role has closed" notice under its title that says how and when it closed (filled, closed by the NGO, or its closing date passed) and a button down to the similar open roles, or a link to all open roles when its cause has none. After 90 days it answers 404, and `/app/saved` shows the role by its title alone.

### A5. Apply

1. On `/jobs/:slug` they press **Apply**.
2. A guest goes to `/login?next=/jobs/:slug` and comes back to the apply dialog after signing in.
3. Sometimes something is missing:
   - the email is not verified, or
   - the profile lacks a required item: name, headline, city, one skill, or a CV when the role asks for one.

   The dialog then lists what is missing, with links. Answers typed so far are kept for the session.
4. The dialog shows:
   - what the NGO will see from their profile, and the CV that will be sent;
   - the role's screening questions;
   - an optional note to the NGO, up to 2,000 characters;
   - the line "HireNGO and its NGOs never ask for money to apply. Report any request for payment."
5. On submit a knot ties, then "Application sent" appears, and a confirmation email follows.

It is a dialog on larger screens and a full-screen sheet on phones.

### A6. Track

- **`/app/applications`:**
  - Active and Closed tabs.
  - Each row shows the role, the NGO, a stage chip, the last update and an unread-message dot.
- **`/app/applications/:id`:**
  - The role summary and the stage timeline.
  - Exactly what was sent, and the conversation.
  - A **Withdraw** button, which asks for confirmation and an optional reason.

### Acceptance criteria

- **T-01** Given a visitor on `/signup`, when they sign up with email and password, then:
  - a `talent` account is created;
  - a verification email is sent;
  - consents are stored with their versions;
  - they see "Check your email", with no session yet;
  - opening the link signs them in and lands them on `/onboarding/talent`.
- **T-02** Given a visitor who has not ticked the 18+ box, when they submit, then sign-up is refused with an inline error and no account is created.
- **T-03** Given an email that is already registered, when someone signs up with it:
  - the page shows the same response as for a new email;
  - the address gets an email suggesting they log in or reset their password.
- **T-04** Given a talent whose causes are Education and Healthcare and whose intent is Volunteer, when `/app` loads, then:
  - "Roles for you" lists open volunteer roles in those causes, newest first;
  - a "See all" link opens `/jobs` with those filters.
- **T-05** Given a profile without a CV, when the talent applies to a role that needs one, then:
  - the dialog lists "Add your CV" and submit stays disabled;
  - their answers are still there when they come back from adding it.
- **T-06** Given a role with two required questions, when the talent submits with one unanswered:
  - an error summary links to that field;
  - nothing is sent.
- **T-07** Given a talent who has already applied, when they open the role:
  - the button reads "Applied · View application";
  - a second request returns `409 ALREADY_APPLIED`.
- **T-08** Given a role that is paused, closed or past its deadline, when anyone tries to apply:
  - a notice replaces the button;
  - the API returns `409 ROLE_NOT_OPEN`.
- **T-09** Given a new application, when it is created, then:
  - the talent gets an email and an in-app notice;
  - the role's creator is notified;
  - the application keeps a snapshot of the profile and CV, so later profile edits do not change what the NGO received.
- **T-10** Given the NGO moves an application to Interview, when the talent opens their applications:
  - the row shows "Interview" and the timeline shows the date;
  - an email has been sent.
- **T-11** Given an active application, when the talent withdraws:
  - the stage becomes `withdrawn` in both views;
  - the conversation becomes read-only;
  - the talent cannot apply to that role again.
- **T-12** Given a role page, when a signed-in talent presses Save, then:
  - the role appears in `/app/saved`;
  - pressing it again removes the role.

  As built: T-12 holds (Phase 2, step 5), from the role's page and from every card. `/app/saved` lists the open roles as cards, the latest saved first, and below them the roles that closed (with the date they closed) or have no page right now (paused, in review, removed, or the NGO suspended; shown by title only), each with Remove. A role unsaved there leaves the list at once.
- **T-13** Every step of this journey works at 360 px with no sideways scrolling, and by keyboard alone.

---

## 4. Journey B: an NGO posts a role and hires

**Screens:** `/signup`, `/onboarding/ngo`, `/org`, `/org/profile`, `/org/verification`, `/org/team`, `/invite/:token`, `/org/opportunities`, `/org/opportunities/new`, `/org/opportunities/:id/edit`, `/org/opportunities/:id/applicants`, `/org/applicants/:id`, `/org/messages`

### B1. Sign up

1. On `/signup` the person picks "I represent an NGO".
2. They create an `ngo` account the same way as in A1.
3. They land on `/onboarding/ngo`.

### B2. Organization

This is step 1 of 3. It creates the organization and makes the person its Owner.

- **Name and legal type:** trust, society or Section 8 company.
- **Causes:** 1 to 4.
- **Location and history:** city, state, and the year it was founded.
- **Website.**
- **Description:** up to 1,000 characters.
- **Logo:** PNG, JPG or WebP, up to 1 MB.
- **Contact email and phone:** for HireNGO staff only; never shown publicly.

  As built: the website, the founding year and the logo are optional. A website typed without `https://` gets it. The logo is sent when the person continues.

  As built, `/org/profile`: the profile editor has a card for each part (basics, logo, mission and story, causes and reach, impact, website and social pages, staff contact). Each opens on its own, saves only its own fields through `PATCH /orgs/:orgId`, and sits beside a preview of the public profile that follows what is typed. It adds four fields to 7.3: a one-line mission, up to four impact figures, the states served and the social pages. Recruiters can read it but not change it. The organization card on `/org` links to it.

### B3. Verification

This is step 2 of 3; the NGO can also come back to it later at `/org/verification`.

- **Darpan ID:** checked as typed against the format of two letters, a year and seven digits, for example `MH/2019/0123456`.
- **Registration number.**
- **Registration certificate:** required.
- **Other certificates, if held:** 12A or 12AB, 80G, CSR-1 and FCRA.
- **Files:** PDF, JPG or PNG, up to 10 MB each, at most eight.

Submitting sets the status to `pending`, and a banner on `/org` shows it.

  As built: documents upload as soon as they are chosen, each with the certificate it is. "Save for later" keeps the Darpan ID and registration number as a draft, and the step checks the Darpan ID's format before saving. The organization card on `/org` shows the status and links to `/org/verification`, which shows where the review stands (with the reviewer's reason and note after a send-back), lets owners and admins fix the details and send them again, and lists the badges once verified. Files are stored as [decision 0004](decisions/0004-file-storage.md) describes.

### B4. First role

This is step 3 of 3 and can be skipped. It opens the posting wizard; the role saves as a draft and can be published once the NGO is verified.

  As built: this step describes posting and then opens `/org`. "Post a role" on `/org/opportunities` opens the wizard.

### B5. Team

1. An Owner or Admin invites someone by email, as Admin or Recruiter.
2. The link is valid for seven days and can be resent or revoked.
3. The invitee signs in or signs up with that email address and joins.

A person belongs to one organization only.

As built, `/org/team` and `/invite/:token`: the team page lists the members with their roles. Owners and Admins invite, send an invite again, withdraw it, change roles and remove members; the Owner hands over ownership from a member's row and becomes an Admin. Anyone but the Owner can leave. Sending again gives a new link and seven more days, and the old link stops working. The email names who invited, the organization and what the role can do. The invite page works signed out: "Create an NGO account" fills in the address, and the confirmation link (or "Log in") returns to the invite, where "Join the team" adds the person. A team holds up to 25 members and 20 invites waiting, and an organization sends up to 30 invite emails an hour. Closing an organization and notices when someone joins or leaves are not built yet.

### B6. Post a role

The wizard has five steps. It saves the draft every few seconds and on every step change. Drafts may be incomplete; the full checks run on publish.

1. **Basics:**
   - Paid job or volunteer role.
   - Title (up to 120 characters), cause, and summary (up to 240).
2. **Details:** description paragraphs, responsibilities, requirements, skills (up to 15) and benefits.
3. **Logistics:**
   - Work mode, plus city and state unless the role is remote.
   - Commitment, hours a week, openings (1 to 100) and deadline (1 to 90 days ahead).
   - Pay for paid jobs: a minimum, an optional maximum, and per month or per year.
   - "CV required": on by default for jobs, off for volunteer roles.
4. **Questions:**
   - Up to five, each a short answer, yes or no, or one choice from two to six options.
   - Each can be required.
   - Yes-or-no and choice questions can have a preferred answer. A different answer is flagged in the pipeline, never rejected automatically.
5. **Preview:**
   - The role exactly as its page will look.
   - A **Publish** button. If the organization is not verified, it says publishing opens once it is.

After **Publish**:
- **Passes the checks:** the role is open and appears in search within a minute.
- **Matches a scam rule:** the role goes to review with the message "Our team is checking this role, usually within a working day."

As built so far (Phase 2, step 3): "Post a role" on `/org/opportunities`, and "Post a Job" in the navbar for NGO members, open the wizard at `/org/opportunities/new`. The draft is made once it has a title and the address moves to `/org/opportunities/:id/edit`; from then on it saves 2.5 seconds after typing stops, on every step change and on leaving the page, and shows when it last saved. Saving a draft checks only the shape and length of each field. Publish runs the full checks, lists every problem and opens the first step that has one. A role that passes opens at once; since step 4 a role the scam checks match goes to `in_review` instead ([6.6](#66-scam-checks)), and the roles page says it is with HireNGO's team for a quick check, usually within a working day. Each role has an apply email on the Logistics step, shown on its page until applying on HireNGO (A5) arrives. "CV required" follows the role's type until it is changed by hand. Screening questions are stored now and asked once applying arrives in Phase 3. "Edit" on the roles page opens a draft (copies included), an open or a paused role in the same wizard. An open or paused role does not save as it is written: "Save changes" runs the publish checks (the deadline only when it changed), keeps the role's address and saves an `opportunity.edit` audit entry; if the change adds a match for the scam checks, the role goes to review too. A role in review or closed cannot be changed.

### B7. Pipeline

The pipeline lives at `/org/opportunities/:id/applicants`.

- **Board view** (1024 px and wider):
  - One column for each active stage, plus Hired.
  - Rejected and withdrawn applications sit behind a "Closed (n)" toggle.
- **List view** (any width; the default below 1024 px): the same information as sortable rows.
- **Each card or row shows:**
  - name, headline and city;
  - "3 of 5 skills" matched;
  - a flag when an answer differs from the preferred one;
  - the date applied and an unread-message dot.
- **Moving applicants:** drag a card on the board, or use the "Move to…" menu, which works by keyboard and touch.
- **Bulk actions:**
  - Select rows, then move or reject them.
  - Rejecting opens an editable message template that is sent to each person.
- **Filters:** stage, skills matched, answer flag, unread messages.

### B8. Applicant

`/org/applicants/:id` shows:
- The profile snapshot, and the CV through a short-lived link (each opening is logged).
- The answers, with flags.
- The timeline.
- Private notes, marked "Only your team sees notes".
- The conversation and the stage control.

### B9. Hire

1. A member moves the applicant to **Hired**.
2. When hires reach the number of openings, they are asked "All openings filled. Close this role?"
3. If they close it, they can send a template message to the applicants who are still active.

### Acceptance criteria

- **N-01** Given a new NGO account, when the Owner finishes the organization step, then:
  - the organization exists with verification `unsubmitted`;
  - they are its Owner;
  - it has no public profile yet.
- **N-02** Given a Darpan ID in the wrong format, when they submit:
  - the field shows the expected format;
  - nothing is submitted.
- **N-03** Given a Darpan ID or registration number already used by another organization, when they submit:
  - it is accepted as `pending` but flagged "Possible duplicate" for the moderator;
  - the NGO is not told.
- **N-04** Given an unverified organization, when a member presses Publish:
  - the role stays a draft with an explanation;
  - the API returns `403 ORG_NOT_VERIFIED`.
- **N-05** Given a verified organization, when a member publishes a role that passes the checks, then the role is `open` and appears on `/jobs` and the NGO profile within a minute.
- **N-06** Given a role whose text asks for a "registration fee", or contains a UPI ID, phone number or personal email address, when it is published, then:
  - it goes to `in_review`, with the matched text highlighted for the moderator;
  - the NGO sees the review notice and a reminder of the rules.
- **N-07** Given a paid role without pay, a volunteer role with pay, a maximum below the minimum, or an on-site or hybrid role without a city, when a member publishes, then field errors block it. These are the same rules as today's Job model.
- **N-08** Given a role that already has applications, when a member edits it, then its type and screening questions are locked, with a note saying why.

  As built: N-04, N-05 and N-07 hold. An unverified organization's Preview says why and links to `/org/verification`, and Publish leaves the draft as it is. N-06 holds (Phase 2, step 4): the role goes to `in_review` and out of search, the moderator sees each match marked in its text, and the roles page says the team is checking it, usually within a working day, with a reminder that roles never ask for money and contact goes through applying. The Preview lists the same rules before publishing. N-08 waits for applications.
- **N-09** Given an invite, when the invitee accepts:
  - within seven days, they join with the invited role;
  - after it has expired or been revoked, the page says "This invite has expired" and nothing changes.
- **N-10** Given a Recruiter on `/org/team`, when the page loads:
  - they can see the members;
  - they cannot invite, change roles or remove anyone, and the API returns 403 if they try.

  As built: N-09 and N-10 hold. An invite already used says so. A Recruiter sees the members and a "Leave the team" button.
- **N-11** Given the pipeline, when a member moves an applicant with "Move to…" by keyboard, then:
  - the stage changes;
  - the history records who moved it and when;
  - a live region announces the move.
- **N-12** Given 20 selected applicants, when a member bulk-rejects them with a message, then:
  - all 20 become `rejected` in one request (up to 100 per request);
  - each person gets the message in their conversation and by email.
- **N-13** Given a private note, when the talent loads their application in the app or through the API, then the note is never included.
- **N-14** Given hires equal to openings, when the member chooses to close the role, then:
  - it closes with the reason `filled`;
  - it leaves search.
- **N-15** Given a role whose deadline has passed, when the hourly job runs:
  - the role closes with the reason `deadline`;
  - its creator is notified.

  As built (Phase 2, step 6): N-15 holds. The job first runs 30 seconds after the server starts, then every hour, one run at a time. The creator gets the email "<title> has closed" with a link to the closed roles; if they have left the team, the owner gets it instead, and nobody is emailed for a suspended or closed organization. The in-app notice waits for notifications in Phase 3.
- **N-16** Given a member of organization A, when they request any record of organization B, then the API returns 404 and never confirms the record exists.
- **N-17** NGO screens work at 768 and 1280 px and are usable at 360 px, where the pipeline shows as a list.

---

## 5. Journey C: an admin keeps the platform safe

**Screens:** `/admin`, `/admin/verifications`, `/admin/verifications/:orgId`, `/admin/opportunities`, `/admin/reports`, `/admin/reports/:id`, `/admin/users`, `/admin/organizations`, `/admin/lists`, `/admin/audit-log`

### C1. Sign in

1. A Super admin creates staff accounts with a server script.
2. The new staff member sets a password through an emailed link.
3. On first sign-in they must set up an authenticator app.

### C2. Dashboard

It shows:
- Pending verifications, and how old the oldest one is.
- Roles in review.
- Open reports by severity.
- Sign-ups this week.

### C3. Verify an NGO

**The queue:** oldest first.

**The detail page shows:**
- The submitted fields and the documents, opened through short-lived links.
- Automatic checks: Darpan format, possible duplicates, and whether the contact email's domain matches the website.
- Earlier decisions on this NGO.

**Actions:**
- **Approve:** choose the badges.
- **Reject:** pick a reason (unreadable document, details don't match, not a registered NGO, other) and add a note.

The target is a decision within two working days.

  As built: `/admin/verifications` has three tabs (waiting, verified, not approved) with the size of each; a waiting NGO is flagged once it has waited over two working days, and the queue shows which automatic checks noticed something. The review page opens documents through the five-minute file links, which staff may now use for verification documents and logos. A badge can be given only when its certificate is among the documents (12A takes a 12A or 12AB certificate). Rejecting needs both a reason and a note, and the NGO sees both. A moderator can also revoke a verified NGO with a reason and a note, which clears its badges and sends it back to fix its details. Every decision is saved in one transaction with an audit entry (who, their role, before and after, the reason and note, the IP address) that cannot be edited or deleted and is kept for two years, and then the NGO's Owner and Admins are emailed. A decision on an NGO that another moderator has just decided is refused. Support staff can read the queue and reviews, but the decision panel tells them only moderators can decide.

### C4. Roles in review

- The rules each role matched are highlighted in its text.
- **Approve** opens the role.
- **Reject** sends it back to draft with a reason.
- "Suspend organization" is one click away for clear scams.

  As built (Phase 2, step 4): `/admin/opportunities` has four tabs (waiting, approved, sent back, removed) with the size of each. A waiting role is flagged once it has waited over a working day, and each row shows the rules it matched and whether it was a change to a live role. The review page lists what the checks found and in which field, then shows the role with every match marked (the pay too, for `pay-outlier`), the organization with a link to its verification review, the author and the role's history. **Approve** opens the role, or pauses it again when it was paused before the change, and lists it while the NGO is verified and active. **Send back** (Reject above) returns it to the drafts, and **Remove** closes it as `removed`; both need a reason (asks for money, contact outside HireNGO, pay, unclear, other) and a note, which the NGO sees on its roles page and, for a role sent back, in the wizard. An open or paused role can be removed from its review page too. A removed role has no public page. Each decision is saved in one transaction with its audit entry, and then the NGO's Owner and Admins and the role's author are emailed. "Suspend organization" waits for the organizations page ([C6](#c6-users-and-organizations)).

### C5. Reports

**The queue:** high severity first (requests for money, fake organizations), then oldest first. Each report shows a preview of what was reported.

**Actions:**
- dismiss
- remove the role
- hide the message
- warn
- suspend the user or the organization

A resolution note is required. The reporter is told the report was reviewed, without details.

### C6. Users and organizations

- Search by name or email, and view a record.
- Suspend or unsuspend, with a reason.
- Sign a user out everywhere.

### C7. Lists

Add, rename or hide causes, skills and cities. Items are hidden, never deleted, so older records still show their labels.

### C8. Audit log

- **What it records:** every staff action and every change to NGO team roles. Each entry has who, what, the target, when, and the IP address.
- **Filters:** by person, action, target and date.
- **Protection:** no screen or endpoint can edit or delete an entry.

### Acceptance criteria

- **A-01** Given a staff account without two-factor sign-in, when it signs in, then it must set it up before it can reach any admin page.
- **A-02** Given an account that is not staff, when it requests any `/admin` page or `/api/v1/admin` endpoint, then it gets the 404 page or a 404 response.
- **A-03** Given a pending NGO, when a moderator approves it, then:
  - its status is `verified` and its badges show;
  - it appears in `/ngos`, and its members can publish;
  - the Owner gets an email;
  - an audit entry is written.
- **A-04** Given a pending NGO, when a moderator rejects it without a reason, then the action is refused.
- **A-05** Given a verified NGO, when a moderator revokes its verification, then:
  - its open roles are paused and leave search;
  - its members see why.
- **A-06** Given a report on a role, when a moderator removes the role, then:
  - the role closes with the reason `removed`;
  - its active applicants get the neutral notice;
  - the report is resolved and the reporter is told;
  - an audit entry is written.
- **A-07** Given a suspended user, when they sign in or use an existing session:
  - they are signed out;
  - they are told the account is suspended, with a contact address.
- **A-08** Given a Support admin, when they try to approve, reject, remove or suspend anything, then the API returns 403.
- **A-09** Given a conversation, when staff want to read it:
  - they can only do so through a report on one of its messages;
  - every view is logged.
- **A-10** Admin screens are desktop-first and work at 768 px.

  As built so far: A-03, A-04, A-05 and A-08 hold for verification decisions, A-08 also holds for role decisions (Phase 2, step 4), and A-02 holds for the API. Other accounts that open an `/admin` page are sent to their own home rather than shown the 404 page. Two-factor sign-in for staff (A-01) is not enforced yet. An approved NGO now appears in `/ngos`, and one whose verification is revoked leaves it. The parts of A-03 and A-05 about publishing and pausing roles wait for those features in Phase 2.

---

## 6. Supporting flows and rules

### 6.1 Sign-in and sessions

- **Passwords:**
  - At least 10 characters, checked against a list of common and breached passwords.
  - No other character rules.
- **Email links:**
  - Verification links are valid for 24 hours and work once; a new one can be requested at most once a minute.
  - Reset links are valid for one hour and work once; using one signs out every other session.
- **Google sign-in:**
  - It links to an existing account with the same verified email.
  - A new Google user picks an account type and confirms 18+ before going on.

  As built: Google sign-in returns to `/welcome`. A new account picks its type there and ticks the 18+ and Terms boxes, and the consents are stored as at email sign-up; then it goes on to that type's onboarding. Until it has a type, every signed-in page sends it to `/welcome`. On `/signup?as=ngo`, the NGO card is already picked on `/welcome`.
- **Sessions:**
  - An httpOnly, Secure, SameSite=Lax cookie.
  - 30 days rolling for talent and NGO members; 12 hours for staff.
  - Settings has "Sign out everywhere".

  As built: account settings (`/app/settings`, `/org/settings`, `/admin/settings`) lists every device signed in, with its browser, system and when it was last used, and signs out any other one. "Sign out everywhere" asks first and ends this session too. Changing the password asks for the current one and offers to sign out the other devices, which is on by default. An account made with Google has no password, so settings emails it a link to set one. Talent and NGO sessions last 30 days and renew once a day while in use; a staff session ends 12 hours after sign-in, however much it is used.
- **Failed sign-ins:**
  - After five failures in 15 minutes, that account waits 15 minutes.
  - Replies never reveal whether an email is registered.

  As built: wrong passwords are counted per email address (any case), whether or not an account uses it, so a locked address gets the same `429 SIGN_IN_LOCKED` answer, with the minutes left, either way. The wait holds even for the right password. Signing in clears the count, and choosing a new password through a reset lifts the lock. The per-IP limit in [8.10](#810-rate-limits) still applies.
- **Return links:** `?next=` accepts only paths on this site.

### 6.2 Saved roles and searches

- **Saved roles:** up to 200. Closed roles stay in the list, marked closed.

  As built (Phase 2, step 5): only an open role can be saved; one already saved stays saved however it changes. A role past its closing date counts as closed. Saving the 201st gets `409 SAVED_LIMIT`. Saved searches wait for Phase 3.
- **Saved searches:** up to 10. Each keeps the `/jobs` filters and a frequency: daily, weekly or off.
- **Digests:**
  - Sent at 08:00 IST, and only when there are new matching roles.
  - Up to 10 roles per digest, with a link to see them all.
  - Every digest has a one-click unsubscribe that turns that search off without signing in.

### 6.3 Messages

- **Who can write:**
  - There is one conversation per application, created with it.
  - Both sides can write while the application is active or hired.
  - It becomes read-only once the application is rejected or withdrawn. A rejection message, if any, is the last message.
- **Content:**
  - Text only, up to 4,000 characters, with line breaks kept.
  - Links open with `rel="nofollow ugc noopener"`.
- **Refresh:** every 15 seconds while a conversation is open; unread counts every 60 seconds elsewhere.
- **Email:** sent when a message is still unread after 15 minutes, at most once an hour per conversation.
- **Safety:**
  - The "never pay" reminder sits above every conversation.
  - A message that mentions payment shows its reader a gentle warning with a report link.
  - Phone numbers are allowed in messages, because interviews need them.

### 6.4 Reports

- **Where:** on role pages, NGO profiles, every message, and public talent profiles.
- **Reasons:**
  - asks for money
  - fake organization
  - misleading role
  - harassment or abuse
  - spam
  - other (details required)

  Details can be up to 500 characters.
- **Limits:** each account can report a target once, and at most 20 times a day.
- **Severity:** "asks for money" and "fake organization" are high; the rest are normal.

### 6.5 Data export and account deletion

**Export:**
1. In settings, the user chooses **Download my data**.
2. A background job builds a zip file holding:
   - JSON of the account and profile;
   - applications, with what was sent;
   - messages sent and received, and saved items;
   - notifications and consents;
   - the user's CV files.
3. The user gets an email with a link valid for 24 hours.

There is one export per day.

**Delete:**
1. In settings, the user chooses **Delete my account**.
2. They confirm with their password (or Google) and by typing DELETE.
3. Straight away:
   - they are signed out everywhere and the profile is hidden;
   - active applications are withdrawn, and NGOs see "Withdrawn: account deleted".
4. After 30 days:
   - the account, profile, CVs and saved items are erased;
   - their messages show as "Deleted user".

Within those 30 days, support can restore the account.

**Owners and safety records:**
- An NGO Owner must first transfer ownership or close the organization.
- Closing an organization closes its roles; it is erased 30 days later.
- Audit entries and reports that name a deleted account are kept for one year for safety, with the email replaced by a one-way hash.

### 6.6 Scam checks

The checks run when a role is published and whenever an open role's text or pay changes. A match sends the role to review; nothing is rejected automatically.

| Rule | Matches |
| :-- | :-- |
| `fee` | Requests for money: registration fee, security deposit, processing fee, training fee, refundable deposit, advance payment, "pay to apply", with common variants and Hinglish spellings |
| `payment-id` | UPI IDs and payment links |
| `contact` | Phone numbers, personal email addresses and messaging-app links in the role text, since contact goes through applications |
| `pay-outlier` | Pay below ₹5,000 or above ₹3,00,000 a month (or the yearly equivalent) |
| `repeat` | The organization had a role rejected in review in the last 30 days |

The rules are kept as data in the server's constants, so they can be tuned from what moderators see.

As built (Phase 2, step 4): the rules are in `server/src/constants/roleReview.js` and read the title, the summary, every list, and the screening questions and their options. `fee` also matches Hinglish (`fees jama karni`, `shulk`) and Hindi (शुल्क, फीस). `payment-id` matches a UPI ID (an @ with no dot after it, such as `name@okaxis`), `upi://pay` links and payment pages such as `rzp.io` and `paypal.me`. `contact` matches Indian mobile and landline numbers, addresses at free email providers, and WhatsApp, Telegram and similar links; amounts such as ₹25,000, dates and Darpan IDs are not taken for phone numbers, and an address at the NGO's own domain is fine. `pay-outlier` applies to paid jobs. `repeat` also counts a role removed in the last 30 days. A change to a live role is held only for a match it did not have before, so a role a moderator approved is not held again for the same words. Each match is saved on the role with its rule and field, at most 20, each cut to 120 characters.

### 6.7 Limits

| What | Limit |
| :-- | :-- |
| Role title, summary | 120 and 240 characters |
| Description, responsibilities, requirements, benefits | Up to 20 items each, 1,000 characters per item |
| Skills on a role | 15 |
| Screening questions | 5, with answers up to 1,000 characters |
| Note to the NGO | 2,000 characters |
| Openings | 1 to 100 |
| Deadline | 1 to 90 days ahead |
| CV | PDF, 5 MB |
| Verification documents | PDF, JPG or PNG; 10 MB each; at most 8 |
| Logo | PNG, JPG or WebP; 1 MB |
| Team | 25 members and 20 pending invites |
| Applications | 20 a day per talent |
| Messages | 4,000 characters; 30 a minute per person |
| Saved roles and searches | 200 and 10 |

---

## 7. Data model

**Conventions:**
- **Database:** MongoDB with Mongoose. Every collection has `createdAt` and `updatedAt`.
- **List ids:** causes and skills are kebab-case ids, as today (`education`, `child-welfare`).
- **Money:** whole rupees.
- **Dates:** stored in UTC, shown in IST.

**Sign-in data** lives in the auth library's own collections and our API never returns it. That covers:
- password hashes and linked Google accounts;
- sessions;
- two-factor secrets and email tokens.

### 7.1 users

| Field | Type | Notes |
| :-- | :-- | :-- |
| email | string | Unique, lower-case |
| emailVerified | boolean | |
| name | string | 1 to 80 characters |
| accountType | `talent`, `ngo` or `staff` | Set at sign-up; staff only by script |
| staffRole | `super`, `moderator` or `support` | Staff only |
| status | `active`, `suspended` or `deleted` | |
| suspension | { reason, by, at } | |
| deletedAt | date | Erased 30 days later |
| ageConfirmedAt | date | |
| consents | [{ kind: `terms` or `privacy`, version, at }] | |
| preferences | { theme, emails: { applicationUpdates, messages, alerts } } | |
| lastActiveAt | date | |

**Indexes:**
- `email` (unique)
- `{ status, deletedAt }`

### 7.2 talentProfiles

| Field | Type | Notes |
| :-- | :-- | :-- |
| user | User | Unique |
| handle | string | Unique when set; for the public page |
| headline | string | Up to 120 characters |
| about | string | Up to 2,000 characters |
| location | { city, state } | state is one of India's 28 states and 8 union territories |
| languages | [{ name, level: `basic`, `fluent` or `native` }] | |
| skills | [string] | Up to 30 |
| causes | [cause id] | Up to 8. Empty until chosen, since every onboarding step can be skipped |
| intents | [`job`, `volunteer`, `project`] | `project` is stored now and used in Phase 2 |
| availability | { hoursPerWeek 1 to 60, modes } | |
| experience | [{ title, organization, start, end, current, summary }] | Up to 20 |
| education | [{ institution, qualification, year }] | Up to 10 |
| links | [{ label, url }] | Up to 5 |
| cv | File | |
| visibility | `private` or `public` | Default `private` |
| completeness | number | 0 to 100, worked out on save |

**Indexes:**
- `user` (unique)
- `handle` (unique, sparse)
- `causes` (MongoDB cannot put two array fields in one index, so `intents`, with three values, has none)

### 7.3 organizations (replaces `ngos`)

| Field | Type | Notes |
| :-- | :-- | :-- |
| name, slug | string | Slug unique |
| legalType | `trust`, `society` or `section8` | |
| description | string | Up to 1,000 characters |
| mission | string | Optional; one line of up to 160 characters |
| impact | [{ value, label }] | Up to 4, such as { value: "1,200", label: "children taught" } |
| statesServed | [state] | States and union territories it works in; empty means only where it is based |
| social | { facebook, instagram, linkedin, x, youtube } | Each a page on that network's own site, or null |
| logo | File | |
| website | string | |
| email, phone | string | For HireNGO staff; never public |
| city, state, foundedYear | | |
| causes | [cause id] | 1 to 4 |
| sdgs | [1 to 17] | Added in Week 2: 1 to 5 UN Sustainable Development Goal numbers, lowest first. Without any, it takes the goals its causes work towards (`constants/sdgs.js`) |
| status | `active`, `suspended` or `closed` | |
| suspension | { reason, by, at } | |
| closure | { by, at } | Added when built: who closed it and when |
| verification | { status, darpanId, registrationNumber, documents: [{ kind, file }], submittedAt, reviewedAt, reviewedBy, reason, possibleDuplicates: [Organization] } | Document kinds: `registration`, `12a`, `12ab`, `80g`, `csr1`, `fcra`, `other` |
| badges | [`12a`, `80g`, `csr1`, `fcra`] | Set by the moderator on approval |
| openRoleCount | number | Kept up to date for the directory. As built: counted when the directory is asked, since a role also leaves the listing when its deadline passes |
| createdBy | User | |

**Indexes:**
- `slug` (unique)
- `verification.darpanId` (not unique; duplicates are flagged instead)
- `{ verification.status, verification.submittedAt }`
- `{ status, verification.status, causes, state }`

### 7.4 memberships

| Field | Type | Notes |
| :-- | :-- | :-- |
| organization | Organization | |
| user | User | |
| role | `owner`, `admin` or `recruiter` | |
| invitedBy | User | |

**Indexes:**
- `user` (unique: one organization per person in the MVP)
- `{ organization, role }`

### 7.5 invites

| Field | Type | Notes |
| :-- | :-- | :-- |
| organization | Organization | |
| email | string | |
| role | `admin` or `recruiter` | |
| tokenHash | string | Only the hash is stored |
| invitedBy | User | |
| expiresAt | date | Seven days after sending |
| acceptedAt, revokedAt | date | |

**Indexes:**
- `tokenHash` (unique)
- `{ organization, email }`

As built: it also stores `sentAt` (the last send, for resending), `acceptedBy` and `revokedBy`.

### 7.6 opportunities (replaces `jobs`)

Today's Job fields and validation stay. These are the changes:

| Field | Change |
| :-- | :-- |
| ngo | Renamed `organization` |
| postedAt | Renamed `publishedAt`; empty until first published |
| status | Now `draft`, `in_review`, `open`, `paused` or `closed` (today `open` or `closed`) |
| closedReason | New: `filled`, `ngo`, `deadline` or `removed` |
| closedAt, pausedAt | New: dates |
| requiresCv | New: boolean |
| questions | New: up to 5 of { id, kind: `text`, `yesno` or `choice`, prompt (up to 200 characters), options (2 to 6), required, preferred } |
| review | New: { flags: [{ rule, match }], decidedBy, decidedAt, reason } |
| organizationName | New: a copy of the NGO's name for search |
| sdgs | New in Week 2: up to 3 UN goal numbers, lowest first; publishing needs one. A new draft starts with its organization's first three, a copy keeps them, and a live role made without any (the sample data) takes its cause's |
| type | Week 2: `job`, `volunteer`, `internship` or `fellowship`. `commitment` loses `internship` and keeps `full-time`, `part-time`, `contract` and `flexible`, which an internship or fellowship has too |
| internship | New in Week 2, only on an internship: { paid, stipend (rupees a month, when paid), credit (academic credit offered), credits (1 to 30, if known), duration, durationUnit (`weeks`, 1 to 52, or `months`, 1 to 12), months (the length in months, for the filters) }. Its schema lives in `models/Internship.js` |
| fellowship | New in Week 2, only on a fellowship: { stipend (rupees a month), months (6 to 24), startDate (the cohort's first day in India, `YYYY-MM-DD`), openTo (any of `students`, `graduates`, `postgraduates` and `professionals`, in that order) }. Its schema lives in `models/Fellowship.js` |
| listed | New: true only while the role is `open` and its organization is active and verified |
| createdBy, updatedBy | New: User |
| counts | New: { applications, views } |

**Validation at publish:**
- Today's rules: pay for paid roles, no pay for volunteer roles, maximum at least the minimum, a city unless remote.
- An internship: no pay, paid or unpaid chosen, the stipend when it is paid, and its length. No other role has internship terms.
- A fellowship: no pay, its stipend, its length, a cohort start on or after the closing date and within a year from today, and at least one group who can apply. No other role has fellowship terms.
- A deadline 1 to 90 days ahead.
- At least one responsibility.
- The limits in [6.7](#67-limits).

**Slugs:** the slugified title plus five random characters, set when the draft is created and never changed.

**Indexes:**
- `slug` (unique)
- `{ organization, status, updatedAt }`
- `{ listed, publishedAt }`
- `{ listed, deadline }`
- `{ status, deadline }` (for the expiry job)

**Atlas Search index:**
- **Searched fields:** title, summary, skills, category, type, mode, commitment, city, state and organizationName.
- **Facets:** category, type, mode and state.

As built so far (Phase 2, step 1): the model is `Opportunity` in the `opportunities` collection, with today's fields and checks, `organization`, `organizationName`, `publishedAt`, the five statuses, `closedReason`, `closedAt`, `pausedAt`, `listed`, `requiresCv`, `createdBy` and `updatedBy`, and the indexes above. `counts` arrives with applications. As built (step 3): `questions` holds the screening questions as above, with ids such as `q-k3x9m2pa`; a question that is not a choice keeps no options, and a preferred answer that is not allowed is dropped. A draft needs only its title: the other required fields and the cross-field rules apply once it leaves `draft`. The slug is made from the title and the organization's slug (`reading-buddy-seva-trust`, then `-2` when taken), set when the draft is created and made again from the final title when it is published; after that it never changes. Until applying on HireNGO arrives (A5), each role also has `applyEmail`, a public address "Apply now" opens an email to, since the organization's own email is for staff only. `listed` changes when a moderator approves or revokes the organization (open roles are listed or unlisted in the same transaction) and when its owner closes it; a rename copies the new name to `organizationName`. Search still matches word starts across those fields; the Atlas Search index waits until there are many more roles. As built (step 4): `review` is { flags: [{ rule, field, match }], from (`draft`, `open` or `paused`), flaggedAt, decision (`approved`, `rejected` or `removed`), decidedBy, decidedAt, reasonCode, reason }. It is set when a role goes to review and kept after the decision, and the queue uses the indexes `{ status, review.flaggedAt }` and `{ review.decision, review.decidedAt }`. A role sent back gets its slug again from its title when it is next published, unless it was live before.

As built (Week 2, step 2): internships are roles with `type: 'internship'`, kept in `opportunities` so they share the wizard, review, saving, expiry and the NGO's roles page. `GET /api/v1/internships` lists them with stipend, academic credit and length filters, and `/internships` is their listing page. Roles posted before with the `internship` commitment become internships when the server starts: paid when they had pay (its monthly amount becomes the stipend), part-time under 30 hours a week, and with no length until the NGO adds one. A stipend over ₹3,00,000 a month matches `pay-outlier`; a small one does not, as small stipends are usual.

As built (Week 2, step 3): fellowships are roles with `type: 'fellowship'` in the same way, with `GET /api/v1/fellowships` (stipend, length, cohort start and who-can-apply filters) and the `/fellowships` page, which opens with a short "What's a fellowship?". The cohort start is kept as a day, not a moment, so it never shifts between time zones, and the wizard turns the CV box on for a fellowship as for a paid job. A stipend over ₹3,00,000 a month matches `pay-outlier`.

### 7.7 applications

| Field | Type | Notes |
| :-- | :-- | :-- |
| opportunity | Opportunity | |
| organization | Organization | Copied for access checks |
| talent | User | |
| stage | see [section 2](#application-stages) | |
| history | [{ from, to, by, at, message }] | |
| snapshot | { name, headline, location, skills, causes, experience, education, links, cv } | Fixed when the application is sent |
| answers | [{ questionId, value }] | |
| coverNote | string | Up to 2,000 characters |
| flags | { preferredMismatch, skillsMatched, skillsAsked } | NGO only |
| viewedAt | date | First time a member opens it |
| withdrawReason | string | |
| conversation | Conversation | |

**Indexes:**
- `{ opportunity, talent }` (unique)
- `{ talent, updatedAt }`
- `{ opportunity, stage, createdAt }`
- `{ organization, stage }`

### 7.8 applicationNotes

| Field | Type | Notes |
| :-- | :-- | :-- |
| application | Application | |
| organization | Organization | |
| author | User | |
| body | string | Up to 2,000 characters |

Notes are a separate collection so that no query built for the talent can include them by mistake.

**Indexes:**
- `{ application, createdAt }`

### 7.9 conversations and messages

**conversations:**

| Field | Type | Notes |
| :-- | :-- | :-- |
| application | Application | Unique |
| organization | Organization | |
| talent | User | |
| state | `open` or `read_only` | |
| lastMessageAt | date | |
| lastMessagePreview | string | Up to 140 characters |
| lastReadAt | { talent, organization } | The NGO's read state is shared by its team |

**Indexes:**
- `application` (unique)
- `{ talent, lastMessageAt }`
- `{ organization, lastMessageAt }`

**messages:**

| Field | Type | Notes |
| :-- | :-- | :-- |
| conversation | Conversation | |
| sender | User | Empty for system messages |
| side | `talent`, `organization` or `system` | |
| body | string | Up to 4,000 characters |
| hiddenAt, hiddenBy | date and User | Set by moderation |

**Indexes:**
- `{ conversation, createdAt }`

### 7.10 savedOpportunities and savedSearches

**savedOpportunities:** user and opportunity.

As built (Phase 2, step 5): the model is `SavedOpportunity` in the `savedOpportunities` collection, with `user`, `opportunity` and `createdAt`, and both indexes below. A saved role whose opportunity is deleted drops out of the list. Deleting the account (6.5) will need to delete these too.

**Indexes:**
- `{ user, opportunity }` (unique)
- `{ user, createdAt }`

**savedSearches:**

| Field | Type | Notes |
| :-- | :-- | :-- |
| user | User | |
| name | string | Up to 60 characters |
| query | { q, category, type, mode, commitment, state, city } | |
| frequency | `daily`, `weekly` or `off` | |
| lastSentAt | date | |
| unsubscribeTokenHash | string | |

**Indexes:**
- `user`
- `{ frequency, lastSentAt }`
- `unsubscribeTokenHash` (unique)

### 7.11 notifications

| Field | Type | Notes |
| :-- | :-- | :-- |
| user | User | |
| type | string | See [section 9](#9-notifications) |
| data | object | Ids and short text for the notice |
| readAt | date | |

**Indexes:**
- `{ user, createdAt }`
- `{ user, readAt }`
- A TTL index that removes notices after 180 days

### 7.12 reports

| Field | Type | Notes |
| :-- | :-- | :-- |
| reporter | User | |
| target | { kind: `opportunity`, `organization`, `message` or `user`, id } | |
| reason | see [6.4](#64-reports) | |
| details | string | Up to 500 characters |
| severity | `high` or `normal` | |
| status | `open`, `resolved` or `dismissed` | |
| resolution | { action, note, by, at } | |

**Indexes:**
- `{ status, severity, createdAt }`
- `{ reporter, target.id }` (unique)

### 7.13 auditLogs

| Field | Type | Notes |
| :-- | :-- | :-- |
| actor | User | |
| actorRole | string | For example `moderator` or `owner` |
| action | string | For example `organization.verify`, `membership.role`, `opportunity.remove`, `user.suspend`, `cv.view` |
| target | { kind, id } | |
| data | object | The changed fields, before and after |
| ip | string | |
| at | date | |

Entries are only ever added: no code path updates or deletes them. They are kept for two years.

As built (Phase 2, step 6): an entry for something HireNGO does on its own, such as the hourly job closing a role at its deadline (`opportunity.expire`), has no actor and the actorRole `system`.

**Indexes:**
- `{ at }`
- `{ actor, at }`
- `{ target.id, at }`

### 7.14 files

| Field | Type | Notes |
| :-- | :-- | :-- |
| owner | User | |
| organization | Organization | For verification documents and logos |
| purpose | `cv`, `verification`, `logo` or `export` | |
| storageKey | string | |
| contentType, size | | |
| status | `uploading`, `scanning`, `clean` or `rejected` | |
| expiresAt | date | For exports |

Every file is private. The API hands out links that are valid for five minutes.

**Indexes:**
- `owner`
- `status`

### 7.15 lists

| Field | Type | Notes |
| :-- | :-- | :-- |
| kind | `cause`, `skill` or `city` | |
| value | string | A kebab-case id |
| label | string | |
| meta | object | A cause's dye colour, or a city's state |
| hidden | boolean | |

Causes start as today's eight, from `client/src/data/categories.js` and `server/src/constants/jobOptions.js`.

As built: moved to Phase 4, with the staff Lists page ([C7](#c7-lists)) that edits it. Until then causes and job types stay in those two files, and the cities offered on `/jobs` come from the open roles (`GET /jobs/cities`).

**Indexes:**
- `{ kind, value }` (unique)

### 7.16 Moving from today's models

Only seed data exists, so nothing live needs migrating.

1. Rename the models and collections:
   - `Ngo` to `Organization`, and `ngos` to `organizations`;
   - `Job` to `Opportunity`, and `jobs` to `opportunities`.
2. Rename two fields: `ngo` to `organization` and `postedAt` to `publishedAt`. Keep `category`, `type`, `mode`, `commitment`, `pay`, `location` and the current validation.
3. Update the seed files and run `npm run seed`, which already replaces only these collections.
4. Keep the public pages `/jobs` and `/jobs/:slug`. `/api/jobs` and `/api/jobs/:slug` stay as aliases of the new endpoints until the client has moved over, then go.
5. Grow the status lists in `server/src/constants/jobOptions.js` and their copies in `client/src/data/jobOptions.js`.

As built: NGOs already sign up as organizations, so instead of a rename the `Ngo` model went and the seed loads the sample NGOs as verified organizations that own the sample roles. The seed replaces only the sample organizations and roles, leaves real ones alone and drops the old `ngos` and `jobs` collections. The client moved to the new endpoints at the same time, so `/api/v1/jobs` went with it rather than staying as an alias. The client has no status list yet; it gains one with the NGO's roles page.

### 7.17 faqs

New in Week 2: the questions on the FAQ page (`/faq`), which staff write at `/admin/faq`.

| Field | Type | Notes |
| :-- | :-- | :-- |
| audience | `everyone`, `talent` or `ngo` | Who the question is for; the page has a tab for each |
| question | string, 10 to 160 | Spaces tidied |
| answer | string, 20 to 2,000 | Plain text; a blank line starts a paragraph |
| slug | string | Made from the question when it is added and never changed, so `/faq#slug` links keep working |
| position | number | The order within its audience |
| visible | boolean | A hidden question leaves the page but stays for staff |
| createdBy, updatedBy | ObjectId | Empty for the starter questions |

As built (Week 2, step 4): `GET /api/v1/faqs` is public, and any staff member may add, edit, move, hide and show questions through `/api/v1/admin/faqs`, since support staff answer people's questions too. Nothing is deleted: a question is hidden instead. Each change is saved in one transaction with its audit entry (`faq.create`, `faq.edit`, `faq.hide`, `faq.show` or `faq.move`), and a move numbers its group afresh. `npm run seed` adds 15 starter questions, five for each group, only while there are none, so later seeds keep what staff wrote.

**Indexes:**
- `{ slug }` (unique)
- `{ audience, position }`

### 7.18 contactMessages

New in Week 2: what people send through Contact us (`/contact`), which staff read at `/admin/contact`.

| Field | Type | Notes |
| :-- | :-- | :-- |
| name | string, 2 to 80 | Spaces tidied |
| email | string | Lower case; where the reply goes |
| topic | `general`, `roles`, `ngo`, `account`, `safety`, `partnership` or `feedback` | |
| message | string, 20 to 3,000 | Plain text |
| reference | string | The last six characters of the id in capitals, quoted in both emails |
| status | `new` or `handled` | |
| handledAt, handledBy | date, ObjectId | Set when a staff member marks it handled; cleared when it moves back |
| createdAt | date | Deleted 12 months later |

As built (Week 2, step 5): `POST /api/v1/contact` is public, with at most 5 messages an hour per IP address, and a hidden field that bots fill in gets a normal answer while nothing is saved or sent. The sender's confirmation repeats nothing they wrote, so the form cannot be used to send someone else text through HireNGO; the copy to `CONTACT_INBOX` replies to the sender. Any staff member can read the inbox and mark messages handled or new, each change saved in one transaction with its audit entry (`contact.handle` or `contact.reopen`).

**Indexes:**
- `{ createdAt }` (TTL, 365 days)
- `{ status, createdAt }`
- `{ status, handledAt: -1 }`

---

## 8. API

### 8.1 Conventions

- **Base path:** `/api/v1`, with JSON and camelCase in both directions. `/api/health` stays where it is.
- **Auth:**
  - A session cookie.
  - Every POST, PUT, PATCH and DELETE must come from the app's own origin (`Origin`, or `Referer` when it is missing), and the cookie is SameSite=Lax. The auth library checks its own routes; a middleware checks ours ([decision 0001](decisions/0001-auth-library.md)).
- **Validation:**
  - Zod schemas, shared with the client forms.
  - Unknown fields are refused, strings are trimmed, and keys starting with `$` are refused.
- **Lists:**
  - Requests take `?page=1&limit=12`, with a maximum limit of 48.
  - Responses are `{ items, total, page, pages, limit }`.
- **Errors:** they keep today's `message` field and add a code and field errors:

```json
{
  "message": "Some details need fixing.",
  "code": "VALIDATION_FAILED",
  "fields": { "title": "Add a title.", "pay.min": "Add the minimum pay." }
}
```

| Status | Codes |
| :-- | :-- |
| 400 | `VALIDATION_FAILED`, `BAD_REQUEST` |
| 401 | `UNAUTHENTICATED` |
| 403 | `FORBIDDEN`, `EMAIL_NOT_VERIFIED`, `ORG_NOT_VERIFIED`, `ACCOUNT_SUSPENDED` |
| 404 | `NOT_FOUND`, also used for records the caller may not see |
| 409 | `ALREADY_APPLIED`, `ROLE_NOT_OPEN`, `INVALID_TRANSITION`, `CONFLICT` |
| 413 | `FILE_TOO_LARGE` |
| 415 | `UNSUPPORTED_FILE` |
| 429 | `RATE_LIMITED`, with a `Retry-After` header |
| 500 | `INTERNAL`, with no stack trace in production |

**Access labels used below:**

| Label | Who |
| :-- | :-- |
| **Public** | Anyone |
| **User** | Any signed-in account |
| **Talent** | A `talent` account |
| **Member** | Any member of the organization in the path |
| **OrgAdmin** | Its Owner or an Admin |
| **Owner** | Its Owner |
| **Staff** | Any staff role |
| **Mod** | A Super or Moderator |

Ownership is always checked as well: talent see only their own records, and members see only their own organization's.

### 8.2 Account

| Method | Path | Access | Purpose |
| :-- | :-- | :-- | :-- |
| Any | `/auth/*` | Public | Sign-up, sign-in, sign-out, Google, email verification, password reset, two-factor. The exact paths follow the auth library. |
| GET | `/me` | User | Account, profile summary, membership, unread counts |
| PATCH | `/me` | User | Name, theme, email preferences |
| POST | `/me/export` | User | Starts a data export (202) |
| DELETE | `/me` | User, recently signed in | Deletes the account (202) |
| GET | `/me/notifications` | User | A page of notifications |
| POST | `/me/notifications/read` | User | `{ ids }` or `{ all: true }` |

As built: `PATCH /me` changes the name only. The theme stays with each device, and email preferences wait until there are emails that can be turned off. Account settings also uses `GET /me/security` (whether the account has a password and a Google link, and the devices signed in, without their session tokens), `DELETE /me/sessions/:sessionId` (signs out one other device), and the auth library's `POST /auth/change-password` and `POST /auth/revoke-sessions`. Changing the email address is not built yet; export and deletion come with Phase 4.

### 8.3 Talent

| Method | Path | Access | Purpose |
| :-- | :-- | :-- | :-- |
| GET | `/me/profile` | Talent | Own profile |
| PUT | `/me/profile` | Talent | Saves the whole profile; returns it with completeness |
| GET | `/me/recommendations` | Talent | "Roles for you" |
| GET | `/talent/:handle` | Public | Public profile, only when visibility is public (Could) |

### 8.4 Organizations and teams

| Method | Path | Access | Purpose |
| :-- | :-- | :-- | :-- |
| GET | `/ngos` | Public | Directory of verified, active NGOs: `q`, `category`, `state`, `page` |
| GET | `/ngos/:slug` | Public | Profile and open roles; 404 unless verified and active |
| GET | `/ngos/:slug/logo` | Public | Redirects to a five-minute link to a listed NGO's logo (added when built) |
| POST | `/orgs` | `ngo` user without an organization | Creates one; the caller becomes Owner |
| GET | `/orgs/:orgId` | Member | The full record, including verification |
| PATCH | `/orgs/:orgId` | OrgAdmin | Profile fields |
| PUT | `/orgs/:orgId/verification` | OrgAdmin | Darpan ID, registration number, documents |
| POST | `/orgs/:orgId/verification/submit` | OrgAdmin | Moves to `pending` |
| GET | `/orgs/:orgId/members` | Member | Team list |
| PATCH | `/orgs/:orgId/members/:userId` | OrgAdmin | Changes a role; nobody but the Owner can change the Owner |
| DELETE | `/orgs/:orgId/members/:userId` | OrgAdmin, or the member themself | Removes a member; the Owner cannot be removed |
| POST | `/orgs/:orgId/transfer` | Owner | `{ userId }` becomes Owner; the old Owner becomes an Admin |
| POST | `/orgs/:orgId/close` | Owner | Closes the organization |
| GET | `/orgs/:orgId/invites` | OrgAdmin | Pending invites |
| POST | `/orgs/:orgId/invites` | OrgAdmin | `{ email, role }` |
| POST | `/orgs/:orgId/invites/:inviteId/resend` | OrgAdmin | Sends it again with a new link and seven more days (added when built) |
| DELETE | `/orgs/:orgId/invites/:inviteId` | OrgAdmin | Revokes an invite |
| GET | `/invites/:token` | Public | Organization name, role, and whether the invite is still valid |
| POST | `/invites/:token/accept` | User | Joins; the email must match the invite |

As built, `POST /orgs/:orgId/close`: the Owner confirms from `/org/team` by typing the organization's name as shown (any case; `400` when it does not match). In one transaction the status becomes `closed` with `closure`, every membership ends so each person can start or join another organization, and the invites waiting are withdrawn; the audit entry lists the members and their roles. The NGO leaves the directory and the verification queue, and a staff decision on it gets `409 ORGANIZATION_CLOSED`. The team is not emailed yet. Its open, paused and in-review roles close with the reason `ngo` and leave the listing; drafts stay drafts, since they were never public. Erasure after 30 days comes with account deletion ([6.5](#65-data-export-and-account-deletion)) in Phase 4.

As built, `/ngos` and `/ngos/:slug`: the directory lists organizations whose verification is `verified` and whose status is `active`, by name, 12 to a page. `state` matches where an NGO is based or any state in `statesServed`, `category` can repeat, `sdg` (since Week 2) keeps the NGOs working towards one UN goal, and `q` searches the name, mission, description, city and state. Cards and profiles carry only public fields, never the email, phone, verification details or documents, and the logo comes through its own public route because file links need a member. Until the move in 7.16, roles still belong to the old `Ngo` model, so the seed also loads the 12 sample NGOs as verified organizations with the same slugs, and only those find their open roles, by slug. An NGO that signs up shows no open roles until posting arrives in Phase 2. The role page's NGO panel links to the profile when there is one (`job.ngo.profile`), and the profile editor links to it once the NGO is verified.

### 8.5 Opportunities and saved roles

| Method | Path | Access | Purpose |
| :-- | :-- | :-- | :-- |
| GET | `/opportunities` | Public | Search: `q`, `category`, `type`, `mode`, `commitment`, `state`, `city`, `sort` (`newest` or `closing`), `page`, `limit`. Returns items with the NGO's name and verified badge, plus facet counts. |
| GET | `/opportunities/:slug` | Public | `{ opportunity, related }` with up to three related roles. Closed roles are shown with `status: "closed"` for 90 days. |
| GET | `/orgs/:orgId/opportunities` | Member | All of the organization's roles, filtered by `status` |
| POST | `/orgs/:orgId/opportunities` | Member | Creates a draft |
| GET | `/orgs/:orgId/opportunities/:id` | Member | One role |
| PATCH | `/orgs/:orgId/opportunities/:id` | Member | Edits it, with the locks in N-08 |
| DELETE | `/orgs/:orgId/opportunities/:id` | Member | Deletes a draft |
| POST | `/orgs/:orgId/opportunities/:id/publish` | Member | Moves to `open` or `in_review` |
| POST | `/orgs/:orgId/opportunities/:id/pause` | Member | Pauses |
| POST | `/orgs/:orgId/opportunities/:id/resume` | Member | Resumes |
| POST | `/orgs/:orgId/opportunities/:id/close` | Member | `{ reason: "filled" or "ngo", message }`; the optional message goes to active applicants |
| POST | `/orgs/:orgId/opportunities/:id/duplicate` | Member | A new draft with the role's content; a closed role is reused this way |
| GET | `/me/saved` | Talent | Saved roles |
| PUT | `/me/saved/:opportunityId` | Talent | Saves a role; safe to repeat |
| DELETE | `/me/saved/:opportunityId` | Talent | Unsaves it |

As built (Phase 2, step 5): `GET /me/saved` returns `{ items, total, limit }`, each item with `state` (`open`, `closed` or `unavailable`) and `savedAt`; an open or closed role comes as a card with `closedAt`, an unavailable one with only its title and NGO name, since it has no page. `GET /me/saved/ids` returns `{ ids, total, limit }` for the save buttons, which read it once per visit rather than every saved role in full. `PUT` gets `404` for a role that is not open (unless it is already saved) and `409 SAVED_LIMIT` at 200; `PUT` and `DELETE` return `{ saved, id, total }` and are safe to repeat. NGO and staff accounts get `403 WRONG_ACCOUNT_TYPE`.

As built so far: the listing is `GET /opportunities` and `GET /opportunities/:slug`. It takes `q`, `category`, `sdg` (one UN goal, by number, since Week 2), `state`, `city`, `type`, `commitment`, `mode`, `sort`, `page` and `limit` (since step 6, `state` written as in the list of states and `commitment` one of `full-time`, `part-time`, `contract`, `internship` or `flexible`), and `GET /opportunities/states` and `GET /opportunities/cities` (with an optional `?state=`) list the places with open roles in place of facet counts. A role's page shows while it is listed and, once published, for 90 days after it closes; drafts, roles in review and roles of a suspended organization answer 404. The roles page (`/org/opportunities`) uses `GET /orgs/:orgId/opportunities` (`status` and `page`, 20 to a page, the latest change first, with `counts` for each status and `all`), `pause`, `resume`, `close`, `duplicate` and `DELETE`. Any member may use them, as the table in section 2 allows Recruiters to close roles. A move the status table forbids, a resume past the deadline, or a role another request moved first gets `409 INVALID_TRANSITION`; a role of another organization gets `404` (N-16). `close` takes only `reason` until applications arrive. Creating, reading, editing and publishing (`POST /orgs/:orgId/opportunities`, `GET` and `PATCH /orgs/:orgId/opportunities/:id`, and `publish`) are built as B6 describes: creating needs only a title; `PATCH` changes the fields sent and gets `409 INVALID_TRANSITION` for a role in review or closed; `publish` answers `403 ORG_NOT_VERIFIED` for an unverified organization and `400 VALIDATION_FAILED` with a message for each field, and saves an `opportunity.create`, `.edit` or `.publish` audit entry. A copy keeps everything the NGO wrote, gets a new slug, and keeps the deadline while it is ahead (otherwise 30 days from now). Each change is saved in one transaction with an audit entry (`opportunity.pause`, `.resume`, `.close`, `.delete` or `.duplicate`).

### 8.6 Applications

| Method | Path | Access | Purpose |
| :-- | :-- | :-- | :-- |
| POST | `/opportunities/:id/applications` | Talent with a verified email | Applies (201) |
| GET | `/me/applications` | Talent | `?state=active` or `closed` |
| GET | `/me/applications/:id` | Talent | One application, without notes or flags |
| POST | `/me/applications/:id/withdraw` | Talent | `{ reason }`, optional |
| GET | `/orgs/:orgId/opportunities/:id/applications` | Member | The pipeline: `stage`, `sort` and the filters; includes flags and unread counts |
| GET | `/orgs/:orgId/applications/:appId` | Member | The full record with notes; sets `viewedAt` on first view |
| POST | `/orgs/:orgId/applications/:appId/stage` | Member | `{ stage, message }`; `409 INVALID_TRANSITION` for a move the rules forbid |
| POST | `/orgs/:orgId/applications/stage` | Member | Bulk: `{ ids, stage, message }`, up to 100 ids |
| POST | `/orgs/:orgId/applications/:appId/notes` | Member | `{ body }` |
| DELETE | `/orgs/:orgId/notes/:noteId` | The note's author or an OrgAdmin | Deletes a note |
| GET | `/orgs/:orgId/applications/:appId/cv` | Member | Redirects to a five-minute link; logged |

An application request:

```http
POST /api/v1/opportunities/665f1c2a9b1e4d0012a3b4c5/applications
Content-Type: application/json

{
  "answers": [
    { "questionId": "q1", "value": "yes" },
    { "questionId": "q2", "value": "I taught maths at a weekend school for two years." }
  ],
  "coverNote": "I live in Pune and I am free on weekends."
}
```

The response, `201 Created`:

```json
{
  "application": {
    "id": "6660a1b29b1e4d0012a3b4d6",
    "stage": "submitted",
    "opportunity": {
      "id": "665f1c2a9b1e4d0012a3b4c5",
      "slug": "weekend-maths-tutor-k3x9p",
      "title": "Weekend maths tutor"
    },
    "createdAt": "2027-01-12T09:30:00.000Z"
  }
}
```

### 8.7 Messages

| Method | Path | Access | Purpose |
| :-- | :-- | :-- | :-- |
| GET | `/conversations` | User | A talent's own conversations, or the organization's for members; includes unread counts |
| GET | `/conversations/:id/messages` | Participant | `?before=<messageId>&limit=30` |
| POST | `/conversations/:id/messages` | Participant | `{ body }` (201); `409 CONFLICT` when read-only |
| POST | `/conversations/:id/read` | Participant | Marks the conversation read for the caller's side |

### 8.8 Saved searches, reports, files and lists

| Method | Path | Access | Purpose |
| :-- | :-- | :-- | :-- |
| GET | `/me/saved-searches` | Talent | Lists saved searches |
| POST | `/me/saved-searches` | Talent | `{ name, query, frequency }` |
| PATCH | `/me/saved-searches/:id` | Talent | Edits one |
| DELETE | `/me/saved-searches/:id` | Talent | Deletes one |
| POST | `/alerts/unsubscribe/:token` | Public | One-click unsubscribe; also answers the `List-Unsubscribe-Post` email header |
| POST | `/reports` | User | `{ target: { kind, id }, reason, details }` (201) |
| POST | `/files` | User | `{ purpose, contentType, size }` returns `{ fileId, uploadUrl }`; the upload link lasts 10 minutes |
| POST | `/files/:id/complete` | The file's owner | Starts the virus scan |
| GET | `/files/:id` | Anyone allowed to see it | Redirects to a five-minute link |
| GET | `/lists/:kind` | Public | `causes`, `skills` or `cities`, with `?q` for type-ahead; cached |

In development, files are stored on local disk behind the same endpoints.

### 8.9 Admin

| Method | Path | Access | Purpose |
| :-- | :-- | :-- | :-- |
| GET | `/admin/stats` | Staff | Queue counts for the dashboard |
| GET | `/admin/verifications` | Staff | `?status=pending`, oldest first |
| GET | `/admin/verifications/:orgId` | Staff | Details, documents, automatic checks, history |
| POST | `/admin/verifications/:orgId/approve` | Mod | `{ badges }` |
| POST | `/admin/verifications/:orgId/reject` | Mod | `{ reason, note }` |
| POST | `/admin/verifications/:orgId/revoke` | Mod | `{ reason, note }` |
| GET | `/admin/opportunities` | Staff | `?status=in_review` |
| POST | `/admin/opportunities/:id/approve` | Mod | Opens the role |
| POST | `/admin/opportunities/:id/reject` | Mod | `{ reason }`; back to draft |
| POST | `/admin/opportunities/:id/remove` | Mod | `{ reason }`; closes it as `removed` |
| GET, POST | `/admin/faqs` | Staff | Week 2: every question, or `{ audience, question, answer }` to add one |
| PATCH | `/admin/faqs/:id` | Staff | Any of `audience`, `question`, `answer` and `visible` |
| POST | `/admin/faqs/:id/move` | Staff | `{ direction }`: `up` or `down` |
| GET | `/admin/contact` | Staff | Week 2: Contact us messages, `?status` (`new` or `handled`) and `page` |
| PATCH | `/admin/contact/:id` | Staff | `{ status }`: `handled` or `new` |
| GET | `/admin/reports` | Staff | `?status` and `severity` |
| GET | `/admin/reports/:id` | Staff | With a preview of the target |
| POST | `/admin/reports/:id/resolve` | Mod | `{ action, note }`, where action is `dismiss`, `remove`, `hide_message`, `warn`, `suspend_user` or `suspend_org` |
| GET | `/admin/users` | Staff | `?q` |
| POST | `/admin/users/:id/suspend` | Mod | `{ reason }` |
| POST | `/admin/users/:id/unsuspend` | Mod | Lifts a suspension |
| POST | `/admin/users/:id/sign-out` | Mod | Ends every session |
| GET | `/admin/orgs` | Staff | `?q` and `status` |
| POST | `/admin/orgs/:id/suspend` | Mod | `{ reason }` |
| POST | `/admin/orgs/:id/unsuspend` | Mod | Lifts a suspension |
| POST | `/admin/emails/resend` | Staff | Resends a verification or invite email |
| GET, POST, PATCH | `/admin/lists/:kind` | Super | Adds, renames or hides list items |
| GET | `/admin/audit-log` | Mod | Filters: `actor`, `action`, `target`, `from`, `to` |

Every admin change writes its audit entry in the same database transaction.

As built (Phase 2, step 4): `GET /admin/opportunities` takes `?queue=` (`waiting`, the default, oldest first; or `approved`, `rejected` or `removed`, latest decision first) and `?page=`, 20 a page, with `counts` for each queue. `GET /admin/opportunities/:id` returns the role, what the checks found, the organization, the author, its history and `canDecide`. Each history entry has `reasonCode` for a moderator's send-back or removal and `closedReason` (`filled` or `ngo`) for an NGO's close, so the two lists of reasons never mix. Reject and remove take `{ reason, note }`: the reason is `fee`, `contact`, `pay`, `unclear` or `other`, and the note up to 1,000 characters. Remove also takes an open or paused role. A decision on a role whose status changed meanwhile gets `409 ROLE_CHANGED`.

### 8.10 Rate limits

| What | Limit |
| :-- | :-- |
| Sign-in | 5 per 15 minutes per account; 20 per 15 minutes per IP address |
| Sign-up and password reset | 5 an hour per IP address |
| Applications | 20 a day per talent |
| Messages | 30 a minute per person |
| Reports | 20 a day per person |
| Uploads | 30 an hour per person |
| Everything else | 300 a minute per IP address |

As built: changing the password is limited to 10 tries in 15 minutes. The per-account sign-in limit counts wrong passwords only, per email address, and then waits 15 minutes ([6.1](#61-sign-in-and-sessions)).

---

## 9. Notifications

| Event | Who | In-app | Email | Can be turned off |
| :-- | :-- | :-: | :-- | :-: |
| Application sent | The talent | ✓ | Confirmation | No |
| New application | The role's creator | ✓ | At most one an hour per role | Yes |
| Stage changed to shortlisted, interview, offered, hired or not selected | The talent | ✓ | ✓ | Yes |
| Application withdrawn | The role's creator | ✓ | — | — |
| New message | The other side (the talent, or the role's creator and members who have written in that conversation) | ✓ | If unread after 15 minutes; at most one an hour per conversation | Yes |
| Verification approved, rejected or revoked | Owner and Admins | ✓ | ✓ | No |
| Role sent to review, approved, rejected or removed | The role's creator | ✓ | ✓ | No |
| Role closes in three days | The role's creator | ✓ | — | — |
| Role closed at its deadline | The role's creator | ✓ | ✓ | Yes |
| Team invite | The invitee | — | ✓ | No |
| Member joined or left | Owner and Admins | ✓ | — | — |
| Saved-search alert | The talent | — | Digest | Yes, per search |
| Report reviewed | The reporter | ✓ | — | — |
| Account suspended | The user | — | ✓ | No |
| Data export ready | The user | ✓ | ✓ | No |
| Password or email changed | The user | — | ✓ | No |

**Delivery:**
- The in-app bell shows the unread count and opens a panel with the latest 20 notices.
- Emails are short and branded, readable without images, and come with a plain-text version.
- A background worker sends them and retries failures.
- Every email that can be turned off has an unsubscribe link and a link to email settings.

As built so far: "Your HireNGO password was changed" goes out after a password change in settings and after a reset, with a link to choose a new password in case it was not them. Changing the email address is not built yet. Since Phase 2, step 6, "Role closed at its deadline" goes out by email to the role's creator, or to the owner if the creator has left the team; the in-app notice waits for the bell.

---

## 10. Non-functional requirements

| Area | Requirement |
| :-- | :-- |
| Performance | **Load:** `/`, `/jobs` and `/jobs/:slug` reach Largest Contentful Paint in under 2.5 s on a mid-range Android phone over 4G.<br>**Bundle:** first JavaScript bundle at most 170 KB gzipped; each app area (`/app`, `/org`, `/admin`) is its own lazy chunk.<br>**API:** 95th-percentile response under 300 ms for reads and 600 ms for writes at demo load. |
| Accessibility | **Standard:** WCAG 2.2 AA, with no serious or critical axe issues.<br>**Manual checks:** keyboard-only and NVDA with Chrome on the three journeys.<br>**Basics:** touch targets of at least 44 px; status never shown by colour alone; reduced motion respected everywhere. |
| Responsive | 360, 768 and 1280 px in both themes. Talent screens are designed for phones first; NGO and admin screens for desktop first. |
| Browsers | **Desktop:** the last two versions of Chrome, Edge, Firefox and Safari.<br>**Mobile:** Chrome on Android, and Safari on iOS 16 and later. |
| Security | OWASP ASVS level 1 as the checklist, plus the rules in the product plan. Secrets only in environment variables, and a dependency audit in CI. |
| Privacy | Consent records, and export and deletion as in [6.5](#65-data-export-and-account-deletion). Logs never hold message text or CV content. Applications are anonymized two years after their role closes. |
| Reliability | **Monitoring:** a health check.<br>**Background jobs:** retried with backoff; failures land in a list for review.<br>**Backups:** a nightly database dump to private storage, kept for seven days, because the free Atlas tier has no backups. |
| Observability | A request id on every log line and error, structured JSON logs, and Sentry on the client, API and worker. |
| Testing | **Unit tests:** the rules (status changes, scam checks, validation, completeness).<br>**API tests:** every endpoint, including refused access, against an in-memory MongoDB.<br>**End-to-end:** Playwright tests for journeys A, B and C, with axe checks.<br>**CI:** everything runs on every push. |
| Code | Today's conventions hold: copy in `client/src/data`, one component per file, and a clean lint and build. |

---

## 11. Demo data and accounts

`npm run seed` grows to load:

- **NGOs:** the 12 sample NGOs as organizations. Nine are verified with badges, two are pending, and one was rejected.
- **Roles:**
  - the 24 sample roles, open;
  - three drafts, one paused and two closed;
  - one role in review that trips the `fee` rule.
- **Talent:** 30 sample profiles across causes and cities.
- **Applications:** about 60, spread across every stage, with notes and conversations.
- **Reports:** two waiting in the admin queue.

As built so far: the seed loads the 12 sample NGOs as organizations, all verified with their badges, and each run replaces the ones the last run loaded; an organization someone made is never touched, and a sample NGO whose slug it uses is skipped. The pending and rejected sample NGOs wait until publishing needs them.

**Demo accounts.** Every address uses the `.example` domain, which cannot receive mail.

| Account | What it is | Shows |
| :-- | :-- | :-- |
| `talent@hirengo.example` | Talent with a complete profile and applications in several stages | Journey A |
| `volunteer@hirengo.example` | New talent with a volunteer intent and an empty profile | Onboarding |
| `ngo-owner@hirengo.example` | Owner of a verified NGO with a busy pipeline | Journey B |
| `recruiter@hirengo.example` | Recruiter in the same NGO | Team permissions |
| `pending-ngo@hirengo.example` | Owner of an NGO awaiting verification | Publishing blocked |
| `moderator@hirengo.example` | Staff moderator | Journey C |

**Passwords and two-factor:**
- Every demo password comes from a `DEMO_PASSWORD` variable in `server/.env`. It is never committed or printed.
- Staff two-factor can be skipped only when `NODE_ENV=development` and `DEMO_MODE=true`.

**Local email and safety:**
- In development, email goes to a local mail catcher, so verification links work without a real inbox.
- As today, the seed refuses to run in production without `--force`.

---

## 12. Definition of done

**Each feature is done when:**
- **Tests:**
  - Its acceptance criteria pass.
  - Automated tests cover it: unit tests, API tests that include refused access, and a Playwright step for its screens.
- **Every condition:**
  - It works at 360, 768 and 1280 px in both themes.
  - It works by keyboard and with reduced motion, and it passes axe.
- **Content and states:**
  - Its copy lives in `client/src/data`.
  - Error, empty and loading states are designed, not left as defaults.
- **Housekeeping:** lint and `npm run build` are clean, and the route and API tables in docs/API.md are updated.

**The MVP is done when:**
- Journeys A, B and C run end to end on the hosted demo with the demo accounts.
- No open bug blocks a journey, loses data, or shows one user's data to another.
- Lighthouse, on a mobile profile, scores at least 90 for Performance and Accessibility on `/`, `/jobs` and `/jobs/:slug`.
- A 10-minute walkthrough script exists for presenting the demo.

---

## 13. Build order

This follows the roadmap in the [product plan](PRODUCT_PLAN.md#8-roadmap).

| Phase | Weeks | From this spec |
| :-- | :-- | :-- |
| 0. Foundations | 1–2 | API conventions and error format ([8.1](#81-conventions)), Zod, test setup, CI, the auth library trial, the demo deployment |
| 1. Identity and profiles | 3–5 | Sign-in ([6.1](#61-sign-in-and-sessions)); users, profiles, organizations, memberships and invites ([7.1](#71-users) to [7.5](#75-invites)); audit log and files ([7.13](#713-auditlogs), [7.14](#714-files)); [8.2](#82-account) to [8.4](#84-organizations-and-teams); journey steps A1 to A3 and B1 to B5 |
| 2. Opportunities and search | 6–7 | Scam checks ([6.6](#66-scam-checks)), opportunities and the move from today's models ([7.6](#76-opportunities-replaces-jobs), [7.16](#716-moving-from-todays-models)), [8.5](#85-opportunities-and-saved-roles), journey steps A4 and B6 |
| 3. Applications and messaging | 8–10 | Saved searches and messages ([6.2](#62-saved-roles-and-searches), [6.3](#63-messages)), [7.7](#77-applications) to [7.11](#711-notifications), [8.6](#86-applications) to [8.8](#88-saved-searches-reports-files-and-lists), [notifications](#9-notifications), journey steps A5, A6 and B7 to B9 |
| 4. Admin and trust | 11–12 | Reports and privacy ([6.4](#64-reports), [6.5](#65-data-export-and-account-deletion)), [7.12](#712-reports), lists ([7.15](#715-lists), moved from Phase 1), [8.9](#89-admin), [8.10](#810-rate-limits), journey C |
| 5. Polish and demo | 13 | [Non-functional requirements](#10-non-functional-requirements), [demo data](#11-demo-data-and-accounts), [definition of done](#12-definition-of-done) |
