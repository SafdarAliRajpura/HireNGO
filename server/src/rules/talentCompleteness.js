import { COMPLETENESS_MIN_SKILLS, COMPLETENESS_POINTS } from '../constants/talentProfile.js'

const hasText = (value) => typeof value === 'string' && value.trim() !== ''

// Each item of the meter, and whether a profile has it. A missing field counts as not done,
// so this works for profiles saved before the editor adds headline, experience and CV.
const CHECKS = {
  name: ({ name }) => hasText(name),
  headline: ({ profile }) => hasText(profile.headline),
  city: ({ profile }) => hasText(profile.location?.city),
  skills: ({ profile }) => (profile.skills?.length ?? 0) >= COMPLETENESS_MIN_SKILLS,
  causes: ({ profile }) => (profile.causes?.length ?? 0) > 0,
  background: ({ profile }) => (profile.experience?.length ?? 0) > 0 || (profile.education?.length ?? 0) > 0,
  cv: ({ profile }) => Boolean(profile.cv),
}

/**
 * Each item of the meter with its points and whether the profile has it, in the order the
 * profile card suggests them: [{ item, points, done }]. The first one not done is the next
 * thing to add. name is the account's name, which lives on the user, not the profile.
 */
export function completenessChecklist({ name, profile = {} }) {
  return Object.entries(COMPLETENESS_POINTS).map(([item, points]) => ({
    item,
    points,
    done: CHECKS[item]({ name, profile }),
  }))
}

/** The completeness score of a talent profile, 0 to 100 (docs/MVP_SPEC.md, A3). */
export function talentCompleteness({ name, profile = {} }) {
  return completenessChecklist({ name, profile }).reduce((score, { points, done }) => score + (done ? points : 0), 0)
}
