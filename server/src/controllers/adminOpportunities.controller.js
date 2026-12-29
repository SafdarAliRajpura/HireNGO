import mongoose from 'mongoose'
import { appUrl } from '../config/appUrl.js'
import { DECIDING_STAFF_ROLES } from '../constants/accounts.js'
import { OPPORTUNITY_ACTIONS } from '../constants/jobOptions.js'
import { ORG_ADMIN_ROLES } from '../constants/organizations.js'
import { ROLE_REVIEW_PAGE_SIZE, ROLE_REVIEW_QUEUES } from '../constants/roleReview.js'
import * as emails from '../emails/roleReview.js'
import AuditLog from '../models/AuditLog.js'
import Membership from '../models/Membership.js'
import Opportunity from '../models/Opportunity.js'
import Organization from '../models/Organization.js'
import { recordAudit, usersById } from '../services/audit.js'
import { sendEmail } from '../services/mailer.js'
import { isPublic } from '../services/publicNgos.js'
import { rulesOf } from '../services/roleReview.js'
import httpError from '../utils/httpError.js'
import { istDateOf } from '../utils/istDate.js'

// The staff review of roles the scam checks held back (docs/MVP_SPEC.md, C4, 6.6 and 8.9): the
// queues, one role's review, and the moderator's decisions. Each decision is saved with its audit
// entry in one transaction, and the NGO's owner, admins and the role's author are then emailed.

const noSuchRole = () => httpError(404, 'No such role.')
const NOT_WAITING = 'This role is not waiting for review any more. Reload to see where it stands.'

function roleIdFrom(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw noSuchRole()
  return req.params.id
}

function noStore(res) {
  res.set('Cache-Control', 'no-store')
  return res
}

// Which roles each queue holds, and in what order: the waiting ones oldest first, the decided
// ones by their latest decision, newest first.
const QUEUE_FILTERS = {
  waiting: { status: 'in_review' },
  approved: { 'review.decision': 'approved' },
  rejected: { 'review.decision': 'rejected' },
  removed: { 'review.decision': 'removed' },
}
const WAITING_SORT = { 'review.flaggedAt': 1, _id: 1 }
const DECIDED_SORT = { 'review.decidedAt': -1, _id: -1 }
const QUEUE_FIELDS = 'title slug status type category organization organizationName review'

/** One role in a queue. */
function queueItem(role) {
  const review = role.review ?? {}
  return {
    id: String(role._id),
    title: role.title,
    slug: role.slug,
    status: role.status,
    type: role.type ?? null,
    category: role.category ?? null,
    organization: { id: String(role.organization), name: role.organizationName },
    from: review.from ?? null,
    rules: rulesOf(review.flags),
    flaggedAt: review.flaggedAt ?? null,
    decision: review.decision ?? null,
    decidedAt: review.decidedAt ?? null,
  }
}

/**
 * GET /api/v1/admin/opportunities?queue=waiting&page=1 (staff)
 * The roles waiting for review, oldest first, or those approved, sent back or removed, latest
 * decision first. Returns { items, total, page, pages, limit, counts }, where counts has the size
 * of each queue.
 */
export async function listReviewRoles(req, res) {
  const queue = req.valid.query.queue ?? 'waiting'
  const page = req.valid.query.page ?? 1
  const filter = QUEUE_FILTERS[queue]
  const [roles, total, ...sizes] = await Promise.all([
    Opportunity.find(filter, QUEUE_FIELDS)
      .sort(queue === 'waiting' ? WAITING_SORT : DECIDED_SORT)
      .skip((page - 1) * ROLE_REVIEW_PAGE_SIZE)
      .limit(ROLE_REVIEW_PAGE_SIZE)
      .lean(),
    Opportunity.countDocuments(filter),
    ...ROLE_REVIEW_QUEUES.map((name) => Opportunity.countDocuments(QUEUE_FILTERS[name])),
  ])
  noStore(res).json({
    items: roles.map(queueItem),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / ROLE_REVIEW_PAGE_SIZE)),
    limit: ROLE_REVIEW_PAGE_SIZE,
    counts: Object.fromEntries(ROLE_REVIEW_QUEUES.map((name, index) => [name, sizes[index]])),
  })
}

// The role as its page would show it, for the moderator to read.
const ROLE_FIELDS = [
  'title',
  'slug',
  'status',
  'listed',
  'type',
  'category',
  'commitment',
  'hoursPerWeek',
  'mode',
  'location',
  'pay',
  'internship',
  'fellowship',
  'summary',
  'description',
  'responsibilities',
  'requirements',
  'skills',
  'benefits',
  'openings',
  'requiresCv',
  'applyEmail',
  'questions',
  'publishedAt',
  'closedAt',
  'closedReason',
  'createdAt',
  'updatedAt',
]

// The steps whose audit entry holds a moderator's reason (fee, contact, pay, unclear or other).
const DECIDED_WITH_REASON = [OPPORTUNITY_ACTIONS.reject, OPPORTUNITY_ACTIONS.remove]

/**
 * An earlier step in the role's life, from its audit entry. reasonCode is a moderator's reason for
 * sending it back or removing it; closedReason is the NGO's for closing it (filled or ngo). Both
 * are saved as data.reason, but they come from different lists.
 */
function historyItem(entry, names) {
  const data = entry.data ?? {}
  return {
    action: entry.action.replace(/^opportunity\./, ''),
    at: entry.at,
    by: names.get(String(entry.actor))?.name ?? null,
    actorRole: entry.actorRole,
    to: data.to ?? null,
    rules: data.flags ?? [],
    reasonCode: DECIDED_WITH_REASON.includes(entry.action) ? (data.reason ?? null) : null,
    closedReason: entry.action === OPPORTUNITY_ACTIONS.close ? (data.reason ?? null) : null,
    note: data.note ?? null,
  }
}

/** Everything the review page shows for one role. */
async function reviewView(roleId, user) {
  const role = await Opportunity.findById(roleId).lean()
  if (!role) throw noSuchRole()
  const [org, entries] = await Promise.all([
    Organization.findById(role.organization, 'name slug city state status verification.status email phone').lean(),
    AuditLog.find({ 'target.id': role._id }).sort({ at: -1 }).limit(30).lean(),
  ])
  const review = role.review ?? null
  const names = await usersById([role.createdBy, review?.decidedBy, ...entries.map((entry) => entry.actor)])
  const author = names.get(String(role.createdBy)) ?? null

  const opportunity = { id: String(role._id) }
  for (const field of ROLE_FIELDS) opportunity[field] = role[field] ?? null
  opportunity.deadline = role.deadline ? istDateOf(role.deadline) : null

  return {
    opportunity,
    review: review && {
      flags: (review.flags ?? []).map(({ rule, field, match }) => ({ rule, field: field ?? null, match: match ?? null })),
      from: review.from,
      flaggedAt: review.flaggedAt,
      decision: review.decision ?? null,
      decidedAt: review.decidedAt ?? null,
      decidedBy: review.decidedBy ? (names.get(String(review.decidedBy))?.name ?? null) : null,
      reasonCode: review.reasonCode ?? null,
      note: review.reason ?? null,
    },
    organization: org && {
      id: String(org._id),
      name: org.name,
      slug: org.slug,
      city: org.city,
      state: org.state,
      status: org.status,
      verification: org.verification?.status ?? 'unsubmitted',
      email: org.email,
      phone: org.phone,
    },
    author: author && { name: author.name, email: author.email },
    history: entries.map((entry) => historyItem(entry, names)),
    canDecide: DECIDING_STAFF_ROLES.includes(user.staffRole),
  }
}

/** GET /api/v1/admin/opportunities/:id (staff): the role, what the checks found and its history. */
export async function getReviewRole(req, res) {
  noStore(res).json(await reviewView(roleIdFrom(req), req.user))
}

/** Emails the organization's owner and admins and the role's author. Failures are only logged. */
async function tellTeam(org, role, build) {
  if (!org) return
  const members = await Membership.find({
    organization: org._id,
    $or: [{ role: { $in: ORG_ADMIN_ROLES } }, { user: role.createdBy }],
  }).lean()
  const people = await usersById(members.map((member) => member.user))
  const site = appUrl()
  await Promise.allSettled([...people.values()].map((user) => sendEmail(build({ user, org, role, appUrl: site }))))
}

/**
 * The review with the decision on it. A role taken from review keeps what held it back; a live
 * role removed without a review gets one that says where it came from.
 */
function decidedReview(role, req, { decision, reasonCode = null, reason = null }) {
  const now = new Date()
  const current = role.status === 'in_review' && role.review ? role.review.toObject() : null
  return {
    flags: current?.flags ?? [],
    from: current?.from ?? (role.status === 'in_review' ? 'draft' : role.status),
    flaggedAt: current?.flaggedAt ?? now,
    decision,
    decidedBy: req.user.id,
    decidedAt: now,
    reasonCode,
    reason,
  }
}

/**
 * Makes a decision in one transaction with its audit entry: the role must be in one of the
 * `from` states, and changes(role, org) gives what to set on it. The team is then emailed, and the
 * response is the review page's new view.
 */
async function decide(req, res, { action, from, notNow, changes, extra = {}, email }) {
  const roleId = roleIdFrom(req)
  let decided = null
  await mongoose.connection.transaction(async (session) => {
    const role = await Opportunity.findById(roleId).session(session)
    if (!role) throw noSuchRole()
    if (!from.includes(role.status)) throw httpError(409, notNow, { code: 'ROLE_CHANGED' })
    const org = await Organization.findById(role.organization, 'name status verification.status').session(session).lean()
    const before = role.status
    const flags = role.status === 'in_review' ? rulesOf(role.review?.flags) : []
    role.set(changes(role, org))
    await role.save({ session, validateModifiedOnly: true })
    await recordAudit(
      req,
      {
        action,
        target: { kind: 'opportunity', id: role._id },
        data: { title: role.title, organization: role.organization, from: before, to: role.status, flags, ...extra },
      },
      { session },
    )
    decided = { role, org }
  })

  await tellTeam(decided.org, decided.role.toObject(), email)
  noStore(res).json(await reviewView(decided.role._id, req.user))
}

/**
 * POST /api/v1/admin/opportunities/:id/approve (moderator)
 * A role in review goes back to where it was headed: open, or paused when a paused role's edit
 * was checked. It is listed while its organization is active and verified.
 */
export async function approveReviewRole(req, res) {
  await decide(req, res, {
    action: OPPORTUNITY_ACTIONS.approve,
    from: ['in_review'],
    notNow: NOT_WAITING,
    changes(role, org) {
      const to = role.review?.from === 'paused' ? 'paused' : 'open'
      return {
        status: to,
        listed: to === 'open' && Boolean(org) && isPublic(org),
        publishedAt: role.publishedAt ?? new Date(),
        review: decidedReview(role, req, { decision: 'approved' }),
      }
    },
    email: emails.roleApproved,
  })
}

/** POST /api/v1/admin/opportunities/:id/reject (moderator) { reason, note }: back to the NGO's drafts. */
export async function rejectReviewRole(req, res) {
  const { reason, note } = req.valid.body
  await decide(req, res, {
    action: OPPORTUNITY_ACTIONS.reject,
    from: ['in_review'],
    notNow: NOT_WAITING,
    changes: (role) => ({
      status: 'draft',
      listed: false,
      review: decidedReview(role, req, { decision: 'rejected', reasonCode: reason, reason: note }),
    }),
    extra: { reason, note },
    email: emails.roleSentBack,
  })
}

/**
 * POST /api/v1/admin/opportunities/:id/remove (moderator) { reason, note }
 * A role in review, open or paused closes for good as `removed`, and its page stops showing.
 */
export async function removeReviewRole(req, res) {
  const { reason, note } = req.valid.body
  await decide(req, res, {
    action: OPPORTUNITY_ACTIONS.remove,
    from: ['in_review', 'open', 'paused'],
    notNow: 'Only a role in review, open or paused can be removed. Reload to see where it stands.',
    changes: (role) => ({
      status: 'closed',
      listed: false,
      closedAt: new Date(),
      closedReason: 'removed',
      review: decidedReview(role, req, { decision: 'removed', reasonCode: reason, reason: note }),
    }),
    extra: { reason, note },
    email: emails.roleRemoved,
  })
}
