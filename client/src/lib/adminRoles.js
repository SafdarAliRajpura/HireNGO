import { adminRoles } from '../data/adminRoles.js'
import { roleReviewReasons } from '../data/roleReviewReasons.js'
import { requestProblem } from './account.js'
import { workingDaysBetween } from './adminVerifications.js'
import { sendJson } from './api.js'

// The staff review of roles the scam checks held back (/api/v1/admin/opportunities). The server
// has the final say on every rule; these match server/src/constants/roleReview.js.

export const ADMIN_ROLES_API = '/admin/opportunities'
export const ROLE_REVIEW_QUEUES = ['waiting', 'approved', 'rejected', 'removed']
export const REVIEW_RULES = ['fee', 'payment-id', 'contact', 'pay-outlier', 'repeat']
export const ROLE_DECISION_REASON_IDS = ['fee', 'contact', 'pay', 'unclear', 'other']
export const ROLE_DECISION_NOTE_MAX_LENGTH = 1000
// A role should not wait longer than this for a decision.
export const ROLE_REVIEW_TARGET_WORKING_DAYS = 1

const errors = adminRoles.review.decision.errors
const labels = adminRoles.fieldLabels

/** The queue and page in the address: ?queue=rejected&page=2 (waiting and page 1 by default). */
export function roleQueueFrom(searchParams) {
  const queue = searchParams.get('queue')
  const page = Number(searchParams.get('page'))
  return {
    queue: ROLE_REVIEW_QUEUES.includes(queue) ? queue : 'waiting',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

/** The API path for a queue's page. */
export function roleQueueApiPath({ queue, page }) {
  return `${ADMIN_ROLES_API}?queue=${queue}${page > 1 ? `&page=${page}` : ''}`
}

/** The search part of the queue's address: '' for the first page of waiting roles. */
export function roleQueueSearch({ queue, page = 1 }) {
  const params = new URLSearchParams()
  if (queue !== 'waiting') params.set('queue', queue)
  if (page > 1) params.set('page', String(page))
  const search = params.toString()
  return search ? `?${search}` : ''
}

/** True when a role has waited longer than the working day a decision should take. */
export function isReviewOverdue(flaggedAt, now = new Date()) {
  return Boolean(flaggedAt) && workingDaysBetween(flaggedAt, now) > ROLE_REVIEW_TARGET_WORKING_DAYS
}

/** Where a match was found, in words: 'description.1' gives "About the role, paragraph 2". */
export function fieldLabel(field) {
  if (!field) return null
  const [name, first, part, second] = field.split('.')
  const n = Number(first) + 1
  if (name === 'questions') return part === 'options' ? labels.option(n, Number(second) + 1) : labels.question(n)
  const label = labels[name]
  if (typeof label === 'function') return label(n)
  return label ?? field
}

/** The words each field matched, as a Map from the field path ('summary') to its matches. */
export function matchesByField(flags = []) {
  const found = new Map()
  for (const flag of flags) {
    if (!flag.field || !flag.match) continue
    if (!found.has(flag.field)) found.set(flag.field, [])
    found.get(flag.field).push(flag.match)
  }
  return found
}

/**
 * The text in parts, [{ text, marked }], with every occurrence of the matches marked (any case).
 * Overlapping matches become one marked part.
 */
export function markParts(text, matches = []) {
  if (!text) return []
  const lower = text.toLowerCase()
  const spans = []
  for (const match of matches) {
    const needle = match.toLowerCase()
    if (!needle) continue
    for (let at = lower.indexOf(needle); at !== -1; at = lower.indexOf(needle, at + needle.length)) {
      spans.push([at, at + needle.length])
    }
  }
  spans.sort((a, b) => a[0] - b[0])
  const merged = []
  for (const span of spans) {
    const last = merged.at(-1)
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1])
    else merged.push([...span])
  }
  const parts = []
  let from = 0
  for (const [start, end] of merged) {
    if (start > from) parts.push({ text: text.slice(from, start), marked: false })
    parts.push({ text: text.slice(start, end), marked: true })
    from = end
  }
  if (from < text.length) parts.push({ text: text.slice(from), marked: false })
  return parts
}

/** The decisions a moderator can make on a role in this status ([] when there is none). */
export function decisionsFor(status) {
  if (status === 'in_review') return ['approve', 'reject', 'remove']
  if (status === 'open' || status === 'paused') return ['remove']
  return []
}

/** The empty decision form. */
export function emptyRoleDecision(decision = 'approve') {
  return { decision, reason: '', note: '' }
}

/** Checks a decision before it is sent. Approving needs nothing more; the others a reason and a note. */
export function validateRoleDecision({ decision, reason, note }) {
  if (decision === 'approve') return {}
  const problems = {}
  if (!ROLE_DECISION_REASON_IDS.includes(reason)) problems.reason = errors.reason
  const text = note.trim()
  if (!text) problems.note = errors.note
  else if ([...text].length > ROLE_DECISION_NOTE_MAX_LENGTH) problems.note = errors.noteTooLong
  return problems
}

/** The body the API takes for the decision. */
export function roleDecisionBody({ decision, reason, note }) {
  return decision === 'approve' ? {} : { reason, note }
}

/** Sends the decision ('approve', 'reject' or 'remove') and returns the review page's new view. */
export function sendRoleDecision(roleId, draft) {
  return sendJson(`${ADMIN_ROLES_API}/${encodeURIComponent(roleId)}/${draft.decision}`, roleDecisionBody(draft))
}

// Codes whose message from the server is written for people, so it is shown as it is.
const SHOWN_AS_SENT = ['ROLE_CHANGED', 'FORBIDDEN']

/**
 * Turns a failed decision (an ApiError) into { fields, message }: fields holds messages for
 * reason and note; message one for the form as a whole (or null).
 */
export function roleDecisionFailure(error) {
  if (error.code === 'VALIDATION_FAILED' && error.fields) {
    const fields = {}
    for (const [key, message] of Object.entries(error.fields)) {
      if (['reason', 'note'].includes(key)) fields[key] ??= message
    }
    return Object.keys(fields).length > 0 ? { fields, message: null } : { fields, message: error.message }
  }
  if (SHOWN_AS_SENT.includes(error.code)) return { fields: {}, message: error.message }
  return { fields: {}, message: requestProblem(error) }
}

/**
 * Why a step in a role's history happened, for the line after "Reason:", or null: a moderator's
 * reason for sending the role back or removing it (reasonCode), or the NGO's for closing it
 * (closedReason).
 */
export function historyReason(entry) {
  if (entry.reasonCode) return roleReviewReasons[entry.reasonCode] ?? roleReviewReasons.other
  if (entry.closedReason) return adminRoles.review.history.closeReasons[entry.closedReason] ?? null
  return null
}
