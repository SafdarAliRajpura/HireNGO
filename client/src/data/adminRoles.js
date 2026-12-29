// Copy for the staff review of roles the scam checks held back, at /admin/opportunities
// (docs/MVP_SPEC.md, C4 and 6.6). Headings are { lead, emphasis }; the emphasis is in italics.

export const adminRoles = {
  queue: {
    eyebrow: 'Platform admin',
    heading: { lead: 'Roles in', emphasis: 'review' },
    intro:
      'Roles the scam checks held back, oldest first. Approve the genuine ones, send back what needs a change, and remove clear scams. Aim to decide within a working day.',
    tabsLabel: 'Role review queues',
    tabs: { waiting: 'Waiting', approved: 'Approved', rejected: 'Sent back', removed: 'Removed' },
    loading: 'Loading the queue',
    loadFailed: {
      heading: { lead: 'We could not load', emphasis: 'the queue' },
      body: 'Check your connection and try again. If it keeps happening, the server may be restarting.',
      action: 'Try again',
    },
    empty: {
      waiting: {
        heading: { lead: 'Nothing is', emphasis: 'waiting' },
        body: 'Every role the checks held back has a decision. New ones appear here.',
      },
      approved: {
        heading: { lead: 'No approved', emphasis: 'roles yet' },
        body: 'Roles you approve are listed here, the latest decision first.',
      },
      rejected: {
        heading: { lead: 'Nothing', emphasis: 'sent back' },
        body: 'Roles sent back to their NGO for a change are listed here.',
      },
      removed: {
        heading: { lead: 'Nothing', emphasis: 'removed' },
        body: 'Roles taken down as scams or for breaking the rules are listed here.',
      },
    },
    // "Held back 2 days ago", "Decided yesterday"
    held: (when) => `Held back ${when}`,
    decided: (when) => `Decided ${when}`,
    overdue: 'Over a working day',
    liveEdit: 'Edit to a live role',
    by: (name) => `at ${name}`,
  },

  // What each check means, for the queue and the review page.
  rules: {
    fee: { label: 'Asks for money', detail: 'Words that ask applicants to pay, such as a registration fee or a deposit.' },
    'payment-id': { label: 'Payment ID or link', detail: 'A UPI ID or a payment link.' },
    contact: {
      label: 'Contact details',
      detail: 'A phone number, personal email address or chat link in the text. Contact should go through HireNGO.',
    },
    'pay-outlier': { label: 'Unusual pay', detail: 'Pay under ₹5,000 or over ₹3,00,000 a month.' },
    repeat: { label: 'Recent rejection', detail: 'This NGO had a role sent back or removed in the last 30 days.' },
  },

  // Where a match was found, from the field path the server gives ('description.1').
  fieldLabels: {
    title: 'Title',
    summary: 'Summary',
    description: (n) => `About the role, paragraph ${n}`,
    responsibilities: (n) => `What they will do, line ${n}`,
    requirements: (n) => `Requirements, line ${n}`,
    skills: () => 'Skills',
    benefits: (n) => `Benefits, line ${n}`,
    question: (n) => `Screening question ${n}`,
    option: (n, m) => `Screening question ${n}, choice ${m}`,
    pay: 'Pay',
    internship: 'Stipend',
    fellowship: 'Stipend',
  },

  review: {
    back: 'All roles in review',
    notFound: {
      meta: { title: 'Role not found' },
      heading: { lead: 'This role is', emphasis: 'not here' },
      body: 'The link may be old, or the NGO may have deleted the draft.',
      action: 'Back to the queue',
    },
    loadFailed: {
      heading: { lead: 'We could not load', emphasis: 'this role' },
      body: 'Check your connection and try again.',
      action: 'Try again',
    },
    at: (name) => `at ${name}`,
    held: (when) => `Held back ${when}`,
    decided: (decision, when, name) => `${decision} ${when}${name ? ` by ${name}` : ''}`,
    decisions: { approved: 'Approved', rejected: 'Sent back', removed: 'Removed' },
    from: {
      draft: 'Held back when it was published.',
      open: 'Held back after an edit to the live role. It is out of search until you decide.',
      paused: 'Held back after an edit to the paused role.',
    },
    sections: {
      checks: 'What the checks found',
      role: 'The role',
      organization: 'Organization',
      history: 'History',
    },
    checks: {
      none: 'No check matched. A moderator can still remove a live role.',
      where: (place) => `In ${place}`,
    },
    role: {
      facts: 'Details',
      type: 'Type',
      types: { job: 'Paid job', volunteer: 'Volunteer role', internship: 'Internship', fellowship: 'Fellowship' },
      cause: 'Cause',
      commitment: 'Commitment',
      place: 'Where',
      pay: 'Pay',
      openings: 'Openings',
      deadline: 'Closes',
      applyEmail: 'Apply email',
      cv: 'CV',
      cvAsked: 'Asked for',
      cvNotAsked: 'Not asked for',
      notGiven: 'Not given',
      summary: 'Summary',
      description: 'About the role',
      responsibilities: 'What they will do',
      requirements: 'Requirements',
      skills: 'Skills',
      benefits: 'Benefits',
      questions: 'Screening questions',
      required: 'Must answer',
      preferred: (answer) => `Hoping for: ${answer}`,
      kinds: { text: 'Short answer', yesno: 'Yes or no', choice: 'One choice' },
      publicPage: 'Public page',
      newTab: '(opens in a new tab)',
    },
    organization: {
      verification: 'Verification',
      openReview: 'Open its verification review',
      place: 'Based in',
      email: 'Contact email',
      phone: 'Phone',
      author: 'Written by',
      suspended: 'This organization is not active.',
    },
    verification: {
      unsubmitted: 'Not sent yet',
      pending: 'Waiting for review',
      verified: 'Verified',
      rejected: 'Not approved',
    },
    history: {
      none: 'Nothing yet.',
      actions: {
        create: 'Draft started',
        edit: 'Edited',
        publish: 'Published',
        pause: 'Paused',
        resume: 'Resumed',
        close: 'Closed',
        delete: 'Deleted',
        duplicate: 'Copied',
        approve: 'Approved',
        reject: 'Sent back',
        remove: 'Removed',
        // By the hourly job, so no one is named.
        expire: 'Closed at its deadline',
      },
      toReview: 'and held back for review',
      by: (name) => `by ${name}`,
      matched: (labels) => `Matched: ${labels}`,
      reason: 'Reason',
      // Why the NGO closed a role, from its close dialog.
      closeReasons: {
        filled: 'The role was filled.',
        ngo: 'The NGO is no longer hiring for it.',
      },
    },
    decision: {
      heading: 'Decision',
      readOnly: 'Only moderators can decide. You can read everything here.',
      settled: {
        draft: 'This role is a draft. If the NGO publishes it again, it goes through the checks again.',
        closed: 'This role is closed. Nothing more to decide.',
      },
      choice: {
        legend: 'What is your decision?',
        approve: { label: 'Approve', description: 'Let it go live as it is.' },
        reject: { label: 'Send back', description: 'Back to the NGO’s drafts, with a note on what to change.' },
        remove: { label: 'Remove', description: 'Close it for good, for a clear scam or a broken rule.' },
      },
      approveFrom: {
        draft: 'It opens and appears in search at once.',
        open: 'It opens again and returns to search.',
        paused: 'It goes back to paused. The NGO resumes it when it is ready.',
      },
      live: {
        intro: 'If this live role turns out to be a scam or breaks the rules, remove it. It closes at once and its page comes down.',
        open: 'Remove this role',
        cancel: 'Cancel',
      },
      reason: { legend: 'Reason' },
      note: {
        label: 'Note to the NGO',
        hint: 'Say what to change, or why it was removed. The NGO sees this on HireNGO and in its email.',
      },
      submit: {
        approve: 'Approve and email the NGO',
        reject: 'Send back and email the NGO',
        remove: 'Remove and email the NGO',
      },
      saving: 'Saving…',
      done: {
        approve: 'Approved. The NGO’s team has been emailed.',
        reject: 'Sent back. The NGO’s team has been emailed.',
        remove: 'Removed. The NGO’s team has been emailed.',
      },
      errors: {
        reason: 'Pick a reason.',
        note: 'Add a note that tells the NGO what to change.',
        noteTooLong: 'Keep the note to 1,000 characters.',
      },
    },
  },
}
