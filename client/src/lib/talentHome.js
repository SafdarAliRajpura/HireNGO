// What the talent home shows: the profile card's next step and the words above "Roles for you".
import { categories } from '../data/categories.js'
import { talentHome } from '../data/talentHome.js'
import { TALENT_ONBOARDING_PATH } from './account.js'
import { itemHref } from './appAreas.js'

export const RECOMMENDATIONS_API = '/me/recommendations'

const { profile: profileCopy, roles: rolesCopy } = talentHome
const listFormat = new Intl.ListFormat('en-IN', { style: 'long', type: 'conjunction' })

/** An onboarding step to open straight away, as in /onboarding/talent?step=causes. */
export function onboardingStepPath(step) {
  return step ? `${TALENT_ONBOARDING_PATH}?step=${encodeURIComponent(step)}` : TALENT_ONBOARDING_PATH
}

/**
 * What the profile card asks for next:
 * - { kind: 'setUp' } while onboarding is not finished;
 * - { kind: 'item', item } for the first item of the checklist that is not done;
 * - { kind: 'done' } when everything is in.
 */
export function nextStep(profile) {
  if (!profile.onboarded) return { kind: 'setUp' }
  const missing = profile.checklist.find((entry) => !entry.done && profileCopy.items[entry.item])
  return missing ? { kind: 'item', item: missing.item } : { kind: 'done' }
}

/** Where an item's action leads: its onboarding step, or its page in the talent area. */
export function itemPath(area, item) {
  const copy = profileCopy.items[item]
  if (copy?.step) return onboardingStepPath(copy.step)
  const page = area.nav.find((navItem) => navItem.id === copy?.page)
  return page ? itemHref(area, page) : area.base
}

/** The short names of the checklist's items, split into done and still missing. */
export function checklistSummary(checklist) {
  const label = (entry) => profileCopy.items[entry.item].short
  const known = checklist.filter((entry) => profileCopy.items[entry.item])
  return {
    done: known.filter((entry) => entry.done).map(label),
    missing: known.filter((entry) => !entry.done).map(label),
  }
}

/** "Education and Healthcare" for ['education', 'healthcare'], in the order the causes are listed. */
export function causeNames(ids = []) {
  return listFormat.format(categories.filter((category) => ids.includes(category.id)).map((category) => category.label))
}

/** The line above "Roles for you", from the filters the server used. */
export function rolesIntro({ causes = [], type = null } = {}) {
  const kind = rolesCopy.kinds[type] ?? rolesCopy.kinds.any
  return rolesCopy.intro(kind, causeNames(causes))
}
