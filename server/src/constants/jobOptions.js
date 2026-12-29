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

// A paid role, an unpaid volunteer opening, an internship (constants/internships.js) or a
// fellowship (constants/fellowships.js).
export const JOB_TYPES = ['job', 'volunteer', 'internship', 'fellowship']

export const WORK_MODES = ['on-site', 'hybrid', 'remote']

// An internship is a kind of role now (JOB_TYPES), not a commitment: it is full-time, part-time or flexible too.
export const COMMITMENTS = ['full-time', 'part-time', 'contract', 'flexible']

export const PAY_PERIODS = ['month', 'year']

// Where a role stands (docs/MVP_SPEC.md, section 2). Only an open role can be listed.
export const OPPORTUNITY_STATUSES = ['draft', 'in_review', 'open', 'paused', 'closed']
// Why a role closed: filled, closed by the NGO, its deadline passed, or removed by a moderator.
export const CLOSED_REASONS = ['filled', 'ngo', 'deadline', 'removed']
// The reasons an NGO may give when it closes a role itself.
export const NGO_CLOSE_REASONS = ['filled', 'ngo']

// An organization's roles page (docs/MVP_SPEC.md, 8.5): roles to a page, and the deadline a copy
// gets, in days from now, when the role it copies has passed its own.
export const ORG_ROLES_PAGE_SIZE = 20
export const COPY_DEADLINE_DAYS = 30

// Writing a role (docs/MVP_SPEC.md, B6 and 6.7). Pay is in whole rupees.
export const ROLE_LIMITS = {
  title: 120,
  summary: 240,
  listItems: 20,
  itemLength: 1000,
  skills: 15,
  skillLength: 60,
  openingsMax: 100,
  hoursPerWeekMax: 60,
  payMax: 10_000_000,
  deadlineMinDays: 1,
  deadlineMaxDays: 90,
  questions: 5,
  promptLength: 200,
  optionsMin: 2,
  optionsMax: 6,
  optionLength: 80,
}

// Screening questions: a short answer, yes or no, or one choice from a list.
export const QUESTION_KINDS = ['text', 'yesno', 'choice']
export const YES_NO = ['yes', 'no']

// How an NGO's changes to its roles are named in the audit log. Each entry's target is the role.
export const OPPORTUNITY_ACTIONS = {
  create: 'opportunity.create',
  edit: 'opportunity.edit',
  publish: 'opportunity.publish',
  pause: 'opportunity.pause',
  resume: 'opportunity.resume',
  close: 'opportunity.close',
  delete: 'opportunity.delete',
  duplicate: 'opportunity.duplicate',
  // A moderator's decisions on a role in review (C4).
  approve: 'opportunity.approve',
  reject: 'opportunity.reject',
  remove: 'opportunity.remove',
  // The hourly job closes a role whose deadline has passed; it has no person as its actor.
  expire: 'opportunity.expire',
}

// A closed role's page shows for this many days after it closed, then answers 404.
export const CLOSED_PAGE_DAYS = 90

// Sort orders the listing accepts, by name.
export const JOB_SORTS = ['newest', 'closing']
