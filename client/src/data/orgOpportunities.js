// Copy for an NGO's roles page at /org/opportunities (docs/MVP_SPEC.md, B6 and 2). Headings are
// { lead, emphasis }; the emphasis is in italics. Dates come formatted.

export const orgOpportunities = {
  eyebrow: 'Your organization',
  heading: { lead: 'Your', emphasis: 'roles' },
  intro:
    'Every role your NGO has written on HireNGO. Pause a role to take it out of search for a while, close it once it is filled, or start a new role from an old one.',
  post: 'Post a role',
  readOnly: 'Your organization is suspended or closed, so its roles can only be read.',
  // Before NGO onboarding has made the organization.
  none: {
    heading: { lead: 'Set up your', emphasis: 'organization' },
    body: 'Tell HireNGO about your NGO first, then post roles.',
    action: 'Set up your organization',
  },
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'your roles' },
    body: 'Check your connection, then try again.',
    action: 'Try again',
  },
  loading: 'Loading your roles',
  filtersLabel: 'Show roles',
  // The filters, with how many roles each holds.
  filters: {
    all: 'All',
    draft: 'Drafts',
    in_review: 'In review',
    open: 'Open',
    paused: 'Paused',
    closed: 'Closed',
  },
  listHeading: (filter, total) => `${filter}: ${total.toLocaleString('en-IN')} ${total === 1 ? 'role' : 'roles'}`,
  empty: {
    all: {
      heading: { lead: 'No roles', emphasis: 'yet' },
      body: 'The roles you post will show here: drafts, open roles and closed ones. Post your first role to begin.',
    },
    draft: {
      heading: { lead: 'No', emphasis: 'drafts' },
      body: 'Roles you start but have not published wait here. They save as you write them.',
    },
    in_review: {
      heading: { lead: 'Nothing in', emphasis: 'review' },
      body: 'When our checks hold a role back for a closer look, it waits here until our team has read it.',
    },
    open: {
      heading: { lead: 'No open', emphasis: 'roles' },
      body: 'Roles that are taking applications show here.',
    },
    paused: {
      heading: { lead: 'No paused', emphasis: 'roles' },
      body: 'Pause an open role to take it out of search without closing it.',
    },
    closed: {
      heading: { lead: 'No closed', emphasis: 'roles' },
      body: 'Roles you close, and those past their deadline, end up here.',
    },
  },
  // Title of the box that explains why a change did not go through.
  failedTitle: 'That did not go through',
  role: {
    status: {
      draft: 'Draft',
      in_review: 'In review',
      open: 'Open',
      paused: 'Paused',
      closed: 'Closed',
    },
    type: { job: 'Paid', volunteer: 'Volunteer', internship: 'Internship', fellowship: 'Fellowship' },
    remote: 'Remote',
    openings: (count) => `${count} ${count === 1 ? 'opening' : 'openings'}`,
    dates: {
      draft: (date) => `Last edited ${date}`,
      in_review: (date) => `Sent for review ${date}`,
      open: (date) => `Closes ${date}`,
      paused: (date) => `Paused on ${date}`,
      closed: (date) => `Closed on ${date}`,
      deadlinePassed: (date) => `Deadline passed on ${date}`,
    },
    reasons: {
      filled: 'Filled',
      ngo: 'Closed by your team',
      deadline: 'Deadline passed',
      removed: 'Removed by HireNGO',
    },
    notes: {
      review:
        'Our team is checking this role, usually within a working day. Roles never ask for money, and contact goes through applying.',
      sentBack: (reason) => `Our team sent this back: ${reason} Open it to read the note and fix it.`,
      removed: (reason) => `Our team removed this role: ${reason}`,
      hidden: 'Hidden from search until your organization is verified.',
      pastDeadline: 'Its deadline has passed, so it takes no more applications. Close it, or duplicate it with a new deadline.',
    },
    // The link to the role's public page; viewFor is read out after it.
    view: 'Public page',
    viewFor: (title) => ` for ${title}`,
    // Read out after Edit.
    editFor: (title) => ` ${title}`,
    actionsLabel: (title) => `Actions for ${title}`,
    actions: {
      edit: 'Edit',
      pause: 'Pause',
      resume: 'Resume',
      close: 'Close',
      duplicate: 'Duplicate',
      delete: 'Delete',
    },
    working: 'Saving…',
    cancel: 'Cancel',
    confirm: {
      close: {
        question: (title) => `Close ${title}?`,
        detail: 'It leaves search at once and cannot open again. Its page stays up, saying it has closed.',
        legend: 'Why is it closing?',
        reasons: [
          { value: 'filled', label: 'We found someone', description: 'The role is filled.' },
          { value: 'ngo', label: 'Another reason', description: 'We are no longer hiring for it.' },
        ],
        missing: 'Choose why the role is closing.',
        action: 'Close role',
      },
      delete: {
        question: (title) => `Delete the draft ${title}?`,
        detail: 'It was never public. This cannot be undone.',
        action: 'Delete draft',
      },
    },
  },
  // Shown, and read out, after each change.
  done: {
    pause: (title) => `${title} is paused and out of search.`,
    resume: (title) => `${title} is open again.`,
    close: (title) => `${title} is closed.`,
    delete: (title) => `The draft ${title} was deleted.`,
    duplicate: (title) => `A draft copy of ${title} was made.`,
    duplicateElsewhere: (title) => `A draft copy of ${title} was made. It is under Drafts.`,
    // After the posting wizard.
    published: (title) => `${title} is live on HireNGO.`,
    // When the scam checks held the role back.
    review: (title) => `${title} is with our team for a quick check, usually within a working day.`,
    saved: (title) => `Your changes to ${title} are saved.`,
    seeDrafts: 'See drafts',
  },
}
