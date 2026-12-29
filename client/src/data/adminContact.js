// Copy for the staff inbox of Contact us messages, at /admin/contact (Week 2). Headings are
// { lead, emphasis }; the emphasis is in italics.

export const adminContact = {
  eyebrow: 'Platform admin',
  heading: { lead: 'Contact', emphasis: 'messages' },
  intro:
    'What people sent through the Contact us page, oldest first. Reply by email, then mark the message handled. We promise a reply within two working days. Messages are deleted 12 months after they arrive.',
  tabsLabel: 'Message queues',
  tabs: { new: 'New', handled: 'Handled' },
  loading: 'Loading the messages',
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'the messages' },
    body: 'Check your connection and try again. If it keeps happening, the server may be restarting.',
    action: 'Try again',
  },
  empty: {
    new: {
      heading: { lead: 'You are', emphasis: 'all caught up' },
      body: 'Every message has been handled. New ones appear here, oldest first.',
    },
    handled: {
      heading: { lead: 'Nothing', emphasis: 'handled yet' },
      body: 'Messages you mark handled are listed here, the latest first.',
    },
  },

  // Short names for the topics a sender picks (server/src/constants/contact.js).
  topics: {
    general: 'General',
    roles: 'Roles',
    ngo: 'NGOs',
    account: 'Account',
    safety: 'Safety',
    partnership: 'Partnership',
    feedback: 'Feedback',
  },

  row: {
    // "Sent 3 days ago", "Handled yesterday by Asha Rao"
    sent: (when) => `Sent ${when}`,
    handled: (when, name) => `Handled ${when}${name ? ` by ${name}` : ''}`,
    reference: (reference) => `Ref. ${reference}`,
    overdue: 'Over two working days',
    reply: 'Reply by email',
    // Read after each button's label, so buttons in a long list can be told apart.
    about: (name) => `(message from ${name})`,
    // The subject of the reply, so the sender can match it to their message.
    replySubject: (reference) => `Re: your message to HireNGO (Ref. ${reference})`,
    more: 'Read all',
    less: 'Show less',
    handle: 'Mark handled',
    reopen: 'Move back to new',
    saving: 'Saving…',
    gone: 'This message is no longer here. It may have been deleted after 12 months.',
  },

  // The note after a change, with a button that undoes it.
  done: {
    handled: (name) => `Marked handled: the message from ${name}.`,
    new: (name) => `Moved back to new: the message from ${name}.`,
    undo: 'Undo',
    undone: 'Undone.',
  },
}
