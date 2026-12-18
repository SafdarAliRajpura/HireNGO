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
 * The completeness score of a talent profile, 0 to 100 (docs/MVP_SPEC.md, A3).
 * name is the account's name, which lives on the user, not the profile.
 */
export function talentCompleteness({ name, profile = {} }) {
  let score = 0
  for (const [item, points] of Object.entries(COMPLETENESS_POINTS)) {
    if (CHECKS[item]({ name, profile })) score += points
  }
  return score
}
