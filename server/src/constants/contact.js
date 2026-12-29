// The Contact Us form (Week 2): what people can write about, its limits, and how long messages
// are kept. client/src/data/contact.js matches the topics and limits.

// What a message can be about, in the form's order.
export const CONTACT_TOPICS = ['general', 'roles', 'ngo', 'account', 'safety', 'partnership', 'feedback']

// How each topic reads in the emails.
export const CONTACT_TOPIC_NAMES = {
  general: 'A general question',
  roles: 'Finding or applying for a role',
  ngo: 'Posting roles or NGO verification',
  account: 'My account or signing in',
  safety: 'A scam or safety concern',
  partnership: 'Partnerships and media',
  feedback: 'Feedback about HireNGO',
}

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  messageMin: 20,
  messageMax: 3000,
}

// The staff inbox: messages waiting for a reply, and those already handled.
export const CONTACT_STATUSES = ['new', 'handled']
export const CONTACT_PAGE_SIZE = 20

// Messages are deleted 12 months after they arrive (the Privacy Policy says so).
export const CONTACT_KEPT_FOR_SECONDS = 365 * 24 * 60 * 60

// How many messages one IP address can send in an hour. Only messages the form accepts count, so
// fixing a mistake never uses one up.
export const CONTACT_PER_HOUR = 5

export const CONTACT_ACTIONS = { handle: 'contact.handle', reopen: 'contact.reopen' }
