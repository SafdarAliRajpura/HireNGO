import { areaRoots } from '../data/areaRoots.js'
import { savedRoles } from '../data/savedRoles.js'
import { formatDate } from './jobFormat.js'

// Saved roles (docs/MVP_SPEC.md, A4, T-12, 6.2 and 8.5).

export const SAVED_API = '/me/saved'
export const SAVED_IDS_API = '/me/saved/ids'
export const SAVED_PAGE = `${areaRoots.talent}/saved`

/** The API path that saves (PUT) or unsaves (DELETE) one role. */
export function savedRolePath(id) {
  return `${SAVED_API}/${encodeURIComponent(id)}`
}

/**
 * What a save button does for the session: 'talent' saves, 'guest' is asked to log in first,
 * 'loading' waits for the session, and 'none' (NGO and staff accounts, or a session that could
 * not load) shows no button.
 */
export function saveMode({ status, user }) {
  if (status === 'signedOut') return 'guest'
  if (status === 'loading') return 'loading'
  if (status === 'signedIn') return user?.accountType === 'talent' ? 'talent' : 'none'
  return 'none'
}

/**
 * The saved roles still saved (isSaved(id) is true), split into those open and those that are
 * not, each in the order given.
 */
export function groupSaved(items, isSaved) {
  const open = []
  const closed = []
  for (const item of items) {
    if (!isSaved(item._id)) continue
    if (item.state === 'open') open.push(item)
    else closed.push(item)
  }
  return { open, closed }
}

/** The note under a saved role that is no longer open: when it closed, or why it has no page. */
export function savedStateNote(item) {
  const { states } = savedRoles.page
  if (item.state !== 'closed') return states.unavailable
  // A role past its closing date that nobody has closed yet closed on that date.
  const date = item.status === 'closed' && item.closedAt ? item.closedAt : item.deadline
  return states.closedOn(formatDate(date))
}

/** What to tell the person when saving or unsaving fails. */
export function savedFailure(error) {
  if (error?.code === 'SAVED_LIMIT') return error.message
  if (error?.status === 404) return savedRoles.notices.notOpen
  return savedRoles.notices.failed
}
