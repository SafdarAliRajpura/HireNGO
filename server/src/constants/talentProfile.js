// Limits and points for talent profiles. See docs/MVP_SPEC.md, A2, A3 and 7.2.

// What a person is looking for. project is stored now and used in Phase 2; until then only
// job and volunteer can be picked.
export const TALENT_INTENTS = ['job', 'volunteer', 'project']
export const PICKABLE_INTENTS = ['job', 'volunteer']

export const MAX_SKILLS = 30
export const SKILL_MAX_LENGTH = 50

export const HOURS_PER_WEEK_MIN = 1
export const HOURS_PER_WEEK_MAX = 60

// The completeness meter (A3). The points add up to 100. They are listed in the order the
// profile card suggests adding them: first what finds better roles, then what NGOs read.
export const COMPLETENESS_POINTS = {
  name: 10,
  causes: 10,
  skills: 20,
  city: 10,
  headline: 15,
  background: 15,
  cv: 20,
}

// "Three or more skills" earns the skills points.
export const COMPLETENESS_MIN_SKILLS = 3

// "Roles for you" on the talent home (A2).
export const RECOMMENDED_ROLES = 6
