import { appAreas } from '../data/appAreas.js'

// Kept in its own file so the public navbar can show avatars without loading the areas' data.
export { initials } from './initials.js'

/** The signed-in area for an account type ('talent', 'ngo' or 'staff'), or undefined. */
export function areaFor(accountType) {
  return appAreas.find((area) => area.accountType === accountType)
}

// An account made with Google has no type until its owner chooses one here.
export const WELCOME_PATH = '/welcome'

/**
 * Where an account lands after signing in: its area's home. An account without a type yet goes
 * to /welcome to choose one; an unknown type goes to the public home page.
 */
export function homeFor(accountType) {
  if (!accountType) return WELCOME_PATH
  return areaFor(accountType)?.base ?? '/'
}

/** The full link for a navigation item: its `to`, or the area's base plus its path. */
export function itemHref(area, item) {
  if (item.to) return item.to
  return item.path ? `${area.base}/${item.path}` : area.base
}

/** The first name to greet someone by: the first word of their name, if any. */
export function firstName(name) {
  return typeof name === 'string' ? (name.trim().split(/\s+/)[0] ?? '') : ''
}
