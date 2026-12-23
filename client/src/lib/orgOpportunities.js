import { CLOSED_PAGE_DAYS } from '../data/jobOptions.js'
import { orgOpportunities } from '../data/orgOpportunities.js'
import { roleReviewReasons } from '../data/roleReviewReasons.js'
import { requestProblem } from './account.js'
import { sendJson } from './api.js'
import { causeOf, formatDate } from './jobFormat.js'

// An NGO's own roles (/api/v1/orgs/:orgId/opportunities): which filter and page are in the
// address, what each role offers, and the requests that move a role. The server has the final
// say on every rule (docs/MVP_SPEC.md, 2); these match server/src/constants/jobOptions.js.

export const ORG_OPPORTUNITIES_PATH = '/org/opportunities'
export const ROLE_FILTERS = ['all', 'draft', 'in_review', 'open', 'paused', 'closed']
export const NGO_CLOSE_REASONS = ['filled', 'ngo']

const copy = orgOpportunities.role

export const rolesApi = (orgId) => `/orgs/${orgId}/opportunities`

/** The filter and page in the address: ?status=draft&page=2 (every role, page 1, by default). */
export function rolesQueryFrom(searchParams) {
  const status = searchParams.get('status')
  const page = Number(searchParams.get('page'))
  return {
    status: ROLE_FILTERS.includes(status) ? status : 'all',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

/** The search part of the address: '' for page 1 of every role. */
export function rolesSearch({ status = 'all', page = 1 }) {
  const params = new URLSearchParams()
  if (status !== 'all') params.set('status', status)
  if (page > 1) params.set('page', String(page))
  const search = params.toString()
  return search ? `?${search}` : ''
}

/** The API path for a filter's page. */
export const rolesApiPath = (orgId, query) => `${rolesApi(orgId)}${rolesSearch(query)}`

/** The posting wizard's addresses, under the roles page at base. */
export const newRolePath = (base) => `${base}/new`
export const editRolePath = (base, id) => `${base}/${id}/edit`

/** True once the role's deadline has gone by. A draft may have none yet. */
export const deadlinePassed = (role, now = Date.now()) => Boolean(role.deadline) && new Date(role.deadline).getTime() < now

const DAY_MS = 24 * 60 * 60 * 1000

/** True while a closed role is in the 90 days after it closed, when its page still shows. */
const closedRecently = (role, now) =>
  Boolean(role.closedAt) && new Date(role.closedAt).getTime() >= now - CLOSED_PAGE_DAYS * DAY_MS

/**
 * True when /jobs/:slug shows the role: while it is listed, and for 90 days after it closed once
 * published, unless our team removed it.
 */
export const hasPublicPage = (role, now = Date.now()) =>
  role.listed ||
  (role.status === 'closed' && Boolean(role.publishedAt) && role.closedReason !== 'removed' && closedRecently(role, now))

/**
 * What a member may do to the role, in the order the buttons show: a draft can be edited or
 * deleted; an open role edited, paused, closed or duplicated; a paused one edited, resumed (before
 * its deadline), closed or duplicated; a closed one duplicated. A role in review waits for staff.
 * canChange is false while the organization is suspended or closed.
 */
export function roleActions(role, { canChange = true, now = Date.now() } = {}) {
  if (!canChange) return []
  switch (role.status) {
    case 'draft':
      return ['edit', 'delete']
    case 'open':
      return ['edit', 'pause', 'close', 'duplicate']
    case 'paused':
      return deadlinePassed(role, now) ? ['edit', 'close', 'duplicate'] : ['edit', 'resume', 'close', 'duplicate']
    case 'closed':
      return ['duplicate']
    default:
      return []
  }
}

// Pause and resume share one button, so focus stays on it when its label flips.
const ACTION_KEYS = { pause: 'toggle', resume: 'toggle' }

/** The key (and id part) of an action's button: 'toggle' for pause and resume. */
export const actionKey = (kind) => ACTION_KEYS[kind] ?? kind

/** "Education · Paid · Pune · 2 openings", or "… · Remote · …". */
export function roleMeta(role) {
  // A draft may not have a cause, type, place or openings yet.
  const place = role.mode === 'remote' ? copy.remote : role.location?.city
  const parts = [
    role.category && causeOf(role.category).label,
    role.type && (copy.type[role.type] ?? role.type),
    place,
    role.openings && copy.openings(role.openings),
  ]
  return parts.filter(Boolean).join(' · ')
}

/** The date that matters for the role's status: when it closes, was paused, closed or last edited. */
export function roleDateLine(role, now = Date.now()) {
  const { dates, reasons } = copy
  switch (role.status) {
    case 'open':
      return deadlinePassed(role, now) ? dates.deadlinePassed(formatDate(role.deadline)) : dates.open(formatDate(role.deadline))
    case 'paused':
      return dates.paused(formatDate(role.pausedAt ?? role.updatedAt))
    case 'closed': {
      const when = dates.closed(formatDate(role.closedAt ?? role.updatedAt))
      return role.closedReason ? `${when} · ${reasons[role.closedReason] ?? role.closedReason}` : when
    }
    case 'in_review':
      return dates.in_review(formatDate(role.updatedAt))
    default:
      return dates.draft(formatDate(role.updatedAt))
  }
}

/** A note on what the role's status means for it now, or null. */
export function roleNote(role, now = Date.now()) {
  if (role.status === 'in_review') return copy.notes.review
  const reason = role.review && (roleReviewReasons[role.review.reasonCode] ?? roleReviewReasons.other)
  if (role.status === 'draft' && role.review?.decision === 'rejected') return copy.notes.sentBack(reason)
  if (role.status === 'closed' && role.review?.decision === 'removed') return copy.notes.removed(reason)
  if (role.status === 'open' && deadlinePassed(role, now)) return copy.notes.pastDeadline
  if (role.status === 'paused' && deadlinePassed(role, now)) return copy.notes.pastDeadline
  if (role.status === 'open' && !role.listed) return copy.notes.hidden
  return null
}

// Refusals whose message from the server reads well as it is.
const SHOWN_AS_SENT = ['INVALID_TRANSITION', 'NOT_FOUND', 'ORGANIZATION_NOT_ACTIVE', 'FORBIDDEN']

/** The message for a change to a role that failed (an ApiError). */
export function roleFailure(error) {
  if (SHOWN_AS_SENT.includes(error.code) && error.message) return error.message
  return requestProblem(error)
}

// Requests. Each returns what the page shows next: { opportunity, counts }, or for a deleted
// draft { deleted: true, counts }.

const roleApi = (orgId, id) => `${rolesApi(orgId)}/${id}`

export const pauseRole = (orgId, id) => sendJson(`${roleApi(orgId, id)}/pause`)
export const resumeRole = (orgId, id) => sendJson(`${roleApi(orgId, id)}/resume`)
export const closeRole = (orgId, id, reason) => sendJson(`${roleApi(orgId, id)}/close`, { reason })
export const duplicateRole = (orgId, id) => sendJson(`${roleApi(orgId, id)}/duplicate`)
export const deleteDraft = (orgId, id) => sendJson(roleApi(orgId, id), undefined, { method: 'DELETE' })
