// Allowed values for roles (opportunities) and NGOs. The cause ids match client/src/data/categories.js.

export const CATEGORIES = [
  'education',
  'healthcare',
  'environment',
  'women-empowerment',
  'child-welfare',
  'disaster-relief',
  'animal-welfare',
  'rural-development',
]

// A paid role or an unpaid volunteer opening.
export const JOB_TYPES = ['job', 'volunteer']

export const WORK_MODES = ['on-site', 'hybrid', 'remote']

export const COMMITMENTS = ['full-time', 'part-time', 'contract', 'internship', 'flexible']

export const PAY_PERIODS = ['month', 'year']

// Where a role stands (docs/MVP_SPEC.md, section 2). Only an open role can be listed.
export const OPPORTUNITY_STATUSES = ['draft', 'in_review', 'open', 'paused', 'closed']
// Why a role closed: filled, closed by the NGO, its deadline passed, or removed by a moderator.
export const CLOSED_REASONS = ['filled', 'ngo', 'deadline', 'removed']

// Sort orders the listing accepts, by name.
export const JOB_SORTS = ['newest', 'closing']
