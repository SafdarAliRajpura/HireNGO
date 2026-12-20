import { adminVerifications } from '../data/adminVerifications.js'
import { requestProblem } from './account.js'
import { sendJson } from './api.js'

// The staff review of NGO verifications (/api/v1/admin/verifications). The server has the final
// say on every rule; these match server/src/constants/verification.js.

export const ADMIN_VERIFICATIONS_API = '/admin/verifications'
export const REVIEW_QUEUES = ['pending', 'verified', 'rejected']
export const BADGES = ['12a', '80g', 'csr1', 'fcra']
export const DECISION_REASON_IDS = ['unreadable', 'mismatch', 'not_registered', 'other']
export const DECISION_NOTE_MAX_LENGTH = 1000
export const REVIEW_TARGET_WORKING_DAYS = 2
// The certificates that back each badge: a 12A badge needs the 12A or the 12AB certificate.
export const BADGE_DOCUMENTS = {
  '12a': ['12a', '12ab'],
  '80g': ['80g'],
  csr1: ['csr1'],
  fcra: ['fcra'],
}

const DAY_MS = 24 * 60 * 60 * 1000
const errors = adminVerifications.review.decision.errors

/** The queue and page in the address: ?status=verified&page=2 (pending and page 1 by default). */
export function queueFrom(searchParams) {
  const status = searchParams.get('status')
  const page = Number(searchParams.get('page'))
  return {
    status: REVIEW_QUEUES.includes(status) ? status : 'pending',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

/** The API path for a queue's page. */
export function queueApiPath({ status, page }) {
  return `${ADMIN_VERIFICATIONS_API}?status=${status}${page > 1 ? `&page=${page}` : ''}`
}

/** The search part of the queue's address: '' for the first page of pending NGOs. */
export function queueSearch({ status, page = 1 }) {
  const params = new URLSearchParams()
  if (status !== 'pending') params.set('status', status)
  if (page > 1) params.set('page', String(page))
  const search = params.toString()
  return search ? `?${search}` : ''
}

function startOfDay(value) {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return date
}

/** Whole days from one date to the next, by the calendar (not 24-hour periods). */
export function daysBetween(from, to) {
  return Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS)
}

/** The working days (Monday to Friday) after `from`, up to and including `to`. */
export function workingDaysBetween(from, to) {
  const days = daysBetween(from, to)
  let count = 0
  const day = startOfDay(from)
  for (let n = 0; n < days; n += 1) {
    day.setDate(day.getDate() + 1)
    if (day.getDay() !== 0 && day.getDay() !== 6) count += 1
  }
  return count
}

/** True when a submission has waited longer than the two working days a decision should take. */
export function isOverdue(submittedAt, now = new Date()) {
  return Boolean(submittedAt) && workingDaysBetween(submittedAt, now) > REVIEW_TARGET_WORKING_DAYS
}

const relative = new Intl.RelativeTimeFormat('en-IN', { numeric: 'auto' })
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** "today", "yesterday" or "3 days ago" within a fortnight, then "on 12 Jan 2027". */
export function whenLabel(value, now = new Date()) {
  const days = daysBetween(value, now)
  if (days >= 0 && days <= 14) return relative.format(-days, 'day')
  return `on ${shortDate.format(new Date(value))}`
}

/** Each badge, and whether the NGO sent a certificate that backs it. */
export function badgeChoices(documents) {
  const kinds = new Set(documents.map((document) => document.kind))
  return BADGES.map((id) => ({ id, available: BADGE_DOCUMENTS[id].some((kind) => kinds.has(kind)) }))
}

/** The empty decision form. */
export function emptyDecision(decision = 'approve') {
  return { decision, badges: [], reason: '', note: '' }
}

/** Checks a decision before it is sent. Approving needs nothing more; the others a reason and a note. */
export function validateDecision({ decision, reason, note }) {
  if (decision === 'approve') return {}
  const problems = {}
  if (!DECISION_REASON_IDS.includes(reason)) problems.reason = errors.reason
  const text = note.trim()
  if (!text) problems.note = errors.note
  else if ([...text].length > DECISION_NOTE_MAX_LENGTH) problems.note = errors.noteTooLong
  return problems
}

/** The body the API takes for the decision. */
export function decisionBody({ decision, badges, reason, note }) {
  if (decision === 'approve') return { badges: BADGES.filter((badge) => badges.includes(badge)) }
  return { reason, note }
}

/** Sends the decision ('approve', 'reject' or 'revoke') and returns the review page's new view. */
export function sendDecision(orgId, draft) {
  return sendJson(`${ADMIN_VERIFICATIONS_API}/${encodeURIComponent(orgId)}/${draft.decision}`, decisionBody(draft))
}

// Codes whose message from the server is written for people, so it is shown as it is.
const SHOWN_AS_SENT = ['VERIFICATION_CHANGED', 'FORBIDDEN']

/**
 * Turns a failed decision (an ApiError) into { fields, message }: fields holds messages for
 * badges, reason and note; message one for the form as a whole (or null).
 */
export function decisionFailure(error) {
  if (error.code === 'VALIDATION_FAILED' && error.fields) {
    const fields = {}
    for (const [key, message] of Object.entries(error.fields)) {
      const field = key.split('.')[0]
      if (['badges', 'reason', 'note'].includes(field)) fields[field] ??= message
    }
    return Object.keys(fields).length > 0 ? { fields, message: null } : { fields, message: error.message }
  }
  if (SHOWN_AS_SENT.includes(error.code)) return { fields: {}, message: error.message }
  return { fields: {}, message: requestProblem(error) }
}

/** "12A, 80G and FCRA" from badge ids, with the names given. */
export function listNames(ids, names) {
  const list = new Intl.ListFormat('en-IN', { style: 'long', type: 'conjunction' })
  return list.format(ids.map((id) => names[id] ?? id))
}
