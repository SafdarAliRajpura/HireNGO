// Account types and states. See docs/MVP_SPEC.md, section 2.

// talent and ngo come from sign-up; staff accounts are made only by a server script.
export const ACCOUNT_TYPES = ['talent', 'ngo', 'staff']
export const SIGN_UP_ACCOUNT_TYPES = ['talent', 'ngo']

export const STAFF_ROLES = ['super', 'moderator', 'support']

export const USER_STATUSES = ['active', 'suspended', 'deleted']

// Password rules from the spec: at least 10 characters, no other composition rules.
export const PASSWORD_MIN_LENGTH = 10
export const PASSWORD_MAX_LENGTH = 128
