import mongoose from 'mongoose'
import {
  COPY_DEADLINE_DAYS,
  OPPORTUNITY_ACTIONS,
  OPPORTUNITY_STATUSES,
  ORG_ROLES_PAGE_SIZE,
} from '../constants/jobOptions.js'
import Opportunity from '../models/Opportunity.js'
import { recordAudit } from '../services/audit.js'
import { isPublic } from '../services/publicNgos.js'
import { freeRoleSlug } from '../services/roleSlug.js'
import httpError from '../utils/httpError.js'

// An organization's own roles, for its members (docs/MVP_SPEC.md, B6, 2 and 8.5): every role by
// status, and the moves an NGO makes itself. Each move is checked against the role's status as
// it is in the database, and saved with its audit entry in one transaction.

const DAY_MS = 24 * 60 * 60 * 1000

// What the roles page shows for each role.
const ROW_FIELDS = [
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
  'deadline',
  'openings',
  'publishedAt',
  'pausedAt',
  'closedAt',
  'closedReason',
  'createdAt',
  'updatedAt',
]
const ROW_PROJECTION = ROW_FIELDS.join(' ')

// What a copy keeps: everything the NGO wrote. Status, dates and the address start afresh.
const COPIED_FIELDS = [
  'title',
  'category',
  'type',
  'commitment',
  'hoursPerWeek',
  'mode',
  'location',
  'pay',
  'summary',
  'description',
  'responsibilities',
  'requirements',
  'skills',
  'benefits',
  'openings',
  'requiresCv',
  'applyEmail',
]

const noSuchRole = () => httpError(404, 'No such role.')
const roleTarget = (role) => ({ kind: 'opportunity', id: role._id })
const invalidMove = (message) => httpError(409, message, { code: 'INVALID_TRANSITION' })

function noStore(res) {
  res.set('Cache-Control', 'no-store')
  return res
}

/** A role as the roles page shows it. Fields the role leaves out are null. */
function toRow(role) {
  const source = typeof role.toObject === 'function' ? role.toObject() : role
  const row = { id: String(source._id) }
  for (const field of ROW_FIELDS) row[field] = source[field] ?? null
  return row
}

/** How many roles the organization has in each status, and in all. */
async function countsOf(orgId) {
  const groups = await Opportunity.aggregate([
    { $match: { organization: orgId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ])
  const counts = Object.fromEntries(OPPORTUNITY_STATUSES.map((status) => [status, 0]))
  for (const group of groups) counts[group._id] = group.count
  counts.all = groups.reduce((sum, group) => sum + group.count, 0)
  return counts
}

/** The role in :id, if it belongs to the caller's organization; 404 otherwise (spec N-16). */
async function findRole(req) {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) throw noSuchRole()
  const role = await Opportunity.findOne({ _id: id, organization: req.organization._id })
  if (!role) throw noSuchRole()
  return role
}

/**
 * Moves the role from the status it has now to the one `changes` sets, with an audit entry, and
 * returns the role afterwards. A role that another request moved first is refused.
 */
async function moveRole(req, role, { action, changes, data = {} }) {
  let moved
  await mongoose.connection.transaction(async (session) => {
    moved = await Opportunity.findOneAndUpdate(
      { _id: role._id, status: role.status },
      { $set: { ...changes, updatedBy: req.user.id } },
      { session, returnDocument: 'after', lean: true },
    )
    if (!moved) throw invalidMove('This role changed a moment ago. Reload the page to see it as it is now.')
    await recordAudit(
      req,
      { action, target: roleTarget(role), data: { title: role.title, from: role.status, to: moved.status, ...data } },
      { session },
    )
  })
  return moved
}

/** { opportunity, counts }: the role as it is now, and the organization's counts. */
async function sendRole(res, req, role, status = 200) {
  noStore(res)
    .status(status)
    .json({ opportunity: toRow(role), counts: await countsOf(req.organization._id) })
}

/**
 * GET /api/v1/orgs/:orgId/opportunities (member) ?status=&page=
 * { items, counts, total, page, pages }: the organization's roles, the latest change first, 20 to
 * a page, and how many it has in each status (counts.all for every role).
 */
export async function listOrgOpportunities(req, res) {
  const { status, page = 1 } = req.valid.query
  const orgId = req.organization._id
  const filter = { organization: orgId, ...(status && { status }) }
  const [items, counts] = await Promise.all([
    Opportunity.find(filter, ROW_PROJECTION)
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * ORG_ROLES_PAGE_SIZE)
      .limit(ORG_ROLES_PAGE_SIZE)
      .lean(),
    countsOf(orgId),
  ])
  const total = status ? counts[status] : counts.all
  noStore(res).json({
    items: items.map(toRow),
    counts,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / ORG_ROLES_PAGE_SIZE)),
  })
}

/** POST /api/v1/orgs/:orgId/opportunities/:id/pause (member): an open role leaves search. */
export async function pauseOpportunity(req, res) {
  const role = await findRole(req)
  if (role.status !== 'open') throw invalidMove('Only an open role can be paused.')
  const moved = await moveRole(req, role, {
    action: OPPORTUNITY_ACTIONS.pause,
    changes: { status: 'paused', listed: false, pausedAt: new Date() },
  })
  await sendRole(res, req, moved)
}

/**
 * POST /api/v1/orgs/:orgId/opportunities/:id/resume (member): a paused role opens again, if its
 * deadline has not passed. It is listed while the organization is active and verified.
 */
export async function resumeOpportunity(req, res) {
  const role = await findRole(req)
  if (role.status !== 'paused') throw invalidMove('Only a paused role can be resumed.')
  if (role.deadline.getTime() < Date.now()) {
    throw invalidMove('Its deadline has passed, so it cannot open again. Close it, or duplicate it and set a new deadline.')
  }
  const moved = await moveRole(req, role, {
    action: OPPORTUNITY_ACTIONS.resume,
    changes: { status: 'open', listed: isPublic(req.organization), pausedAt: null },
  })
  await sendRole(res, req, moved)
}

/**
 * POST /api/v1/orgs/:orgId/opportunities/:id/close (member) { reason: 'filled' or 'ngo' }
 * An open or paused role closes for good. Its page stays, saying it has closed.
 */
export async function closeOpportunity(req, res) {
  const role = await findRole(req)
  if (!['open', 'paused'].includes(role.status)) {
    throw invalidMove(role.status === 'closed' ? 'This role is closed already.' : 'Only an open or paused role can be closed.')
  }
  const { reason } = req.valid.body
  const moved = await moveRole(req, role, {
    action: OPPORTUNITY_ACTIONS.close,
    changes: { status: 'closed', listed: false, closedAt: new Date(), closedReason: reason },
    data: { reason },
  })
  await sendRole(res, req, moved)
}

/**
 * DELETE /api/v1/orgs/:orgId/opportunities/:id (member): deletes a draft, which was never public.
 * Returns { deleted: true, counts }. Any other role is closed instead.
 */
export async function deleteOpportunity(req, res) {
  const role = await findRole(req)
  if (role.status !== 'draft') throw invalidMove('Only a draft can be deleted. Close the role instead.')
  await mongoose.connection.transaction(async (session) => {
    const { deletedCount } = await Opportunity.deleteOne({ _id: role._id, status: 'draft' }, { session })
    if (deletedCount === 0) throw invalidMove('This role changed a moment ago. Reload the page to see it as it is now.')
    await recordAudit(req, { action: OPPORTUNITY_ACTIONS.delete, target: roleTarget(role), data: { title: role.title } }, { session })
  })
  noStore(res).json({ deleted: true, counts: await countsOf(req.organization._id) })
}

/**
 * POST /api/v1/orgs/:orgId/opportunities/:id/duplicate (member)
 * A new draft with everything the NGO wrote for the role. It keeps the deadline while that is
 * still ahead; otherwise the copy closes 30 days from now. Returns 201 { opportunity, counts }.
 */
export async function duplicateOpportunity(req, res) {
  const role = await findRole(req)
  const org = req.organization
  const source = role.toObject()
  const fields = Object.fromEntries(COPIED_FIELDS.filter((field) => source[field] != null).map((field) => [field, source[field]]))
  const now = Date.now()
  const deadline = role.deadline.getTime() > now ? role.deadline : new Date(now + COPY_DEADLINE_DAYS * DAY_MS)
  const slug = await freeRoleSlug(role.title, org)

  let copy
  await mongoose.connection.transaction(async (session) => {
    ;[copy] = await Opportunity.create(
      [
        {
          ...fields,
          slug,
          organization: org._id,
          organizationName: org.name,
          deadline,
          status: 'draft',
          listed: false,
          createdBy: req.user.id,
        },
      ],
      { session },
    )
    await recordAudit(
      req,
      { action: OPPORTUNITY_ACTIONS.duplicate, target: roleTarget(copy), data: { title: role.title, copiedFrom: role._id } },
      { session },
    )
  })
  await sendRole(res, req, copy, 201)
}
