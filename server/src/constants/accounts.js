// Account types and states. See docs/MVP_SPEC.md, section 2.

// talent and ngo come from sign-up; staff accounts are made only by a server script.
export const ACCOUNT_TYPES = ['talent', 'ngo', 'staff']
export const SIGN_UP_ACCOUNT_TYPES = ['talent', 'ngo']

export const STAFF_ROLES = ['super', 'moderator', 'support']
// Staff who may decide verifications, roles in review and reports. Support staff only read.
export const DECIDING_STAFF_ROLES = ['super', 'moderator']

export const USER_STATUSES = ['active', 'suspended', 'deleted']

// Password rules from the spec: at least 10 characters, no other composition rules.
export const PASSWORD_MIN_LENGTH = 10
export const PASSWORD_MAX_LENGTH = 128

// Names are 1 to 80 characters (docs/MVP_SPEC.md, 7.1).
export const NAME_MAX_LENGTH = 80

// Failed sign-ins (docs/MVP_SPEC.md, 6.1): five wrong passwords for one email address within
// 15 minutes, and that address waits 15 minutes before it can try again.
export const SIGN_IN_MAX_FAILURES = 5
export const SIGN_IN_FAILURE_WINDOW_MINUTES = 15
export const SIGN_IN_LOCK_MINUTES = 15

// Sessions (docs/MVP_SPEC.md, 6.1): 30 days, renewed as they are used, for talent and NGO
// members; staff are signed out 12 hours after they sign in, however active they are.
export const SESSION_DAYS = 30
export const STAFF_SESSION_HOURS = 12
