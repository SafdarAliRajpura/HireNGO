// The staff review of NGO verifications (docs/MVP_SPEC.md, C3 and 8.9).

// The queues a moderator can open, by verification status.
export const REVIEW_QUEUES = ['pending', 'verified', 'rejected']
export const REVIEW_PAGE_SIZE = 20

// Why a moderator rejects or revokes a verification. The label opens the email to the NGO, and
// client/src/data/orgVerification.js holds the same labels for the app.
export const DECISION_REASONS = {
  unreadable: 'A document could not be read.',
  mismatch: 'The details do not match the documents.',
  not_registered: 'We could not confirm that this is a registered NGO.',
  other: 'Something needs another look.',
}
export const DECISION_REASON_IDS = Object.keys(DECISION_REASONS)
export const DECISION_NOTE_MAX_LENGTH = 1000

// The certificates that back each badge: a 12A badge needs the 12A or the 12AB certificate.
export const BADGE_DOCUMENTS = {
  '12a': ['12a', '12ab'],
  '80g': ['80g'],
  csr1: ['csr1'],
  fcra: ['fcra'],
}

// Decisions are due within two working days of the submission.
export const REVIEW_TARGET_WORKING_DAYS = 2

// The audit actions for each decision.
export const DECISION_ACTIONS = {
  approve: 'organization.verify',
  reject: 'organization.reject',
  revoke: 'organization.revoke',
}

// Free email services: a contact address on one of these never matches the NGO's website.
export const FREE_EMAIL_DOMAINS = [
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'rediffmail.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'zoho.com',
]
