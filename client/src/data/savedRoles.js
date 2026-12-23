// Saved roles (docs/MVP_SPEC.md, A4, T-12 and 6.2): the save button on role cards and pages, the
// short notice after saving, and the /app/saved page.

export const savedRoles = {
  button: {
    save: 'Save role',
    saved: 'Saved',
    // The button is a toggle (aria-pressed), so its name stays the same either way.
    label: (title) => `Save ${title}`,
    guestLabel: (title) => `Save ${title}: log in first`,
  },
  notices: {
    saved: (title) => `Saved ${title}.`,
    removed: (title) => `Removed ${title} from your saved roles.`,
    view: 'See saved roles',
    dismiss: 'Close this message',
    notOpen: 'This role is no longer open, so it cannot be saved.',
    failed: 'That did not go through. Check your connection and try again.',
  },
  page: {
    heading: { lead: 'Saved', emphasis: 'roles' },
    intro: 'Roles you have kept for later. A role that closes stays here, marked closed, until you remove it.',
    count: (total, limit) => `${total} of ${limit} saved`,
    loading: 'Loading your saved roles',
    open: 'Still open',
    closed: {
      heading: 'No longer open',
      intro: 'These roles have closed or are not taking applicants right now.',
    },
    states: {
      closedOn: (date) => `Closed on ${date}`,
      unavailable: 'Not open right now. The NGO may have paused it, or our team is checking it.',
    },
    savedOn: (date) => `Saved on ${date}`,
    remove: 'Remove',
    removeLabel: (title) => `Remove ${title} from your saved roles`,
    empty: {
      heading: { lead: 'No saved roles', emphasis: 'yet' },
      body: 'Press Save on any role to keep it here for later.',
      action: 'Find roles',
    },
    loadFailed: {
      heading: { lead: 'Your saved roles', emphasis: 'did not load' },
      body: 'Check your connection, then try again.',
      action: 'Try again',
    },
  },
}
