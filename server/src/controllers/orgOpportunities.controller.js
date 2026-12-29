import mongoose from 'mongoose'
import {
  COPY_DEADLINE_DAYS,
  OPPORTUNITY_ACTIONS,
  OPPORTUNITY_STATUSES,
  ORG_ROLES_PAGE_SIZE,
} from '../constants/jobOptions.js'
import { monthsOf } from '../constants/internships.js'
import { ROLE_SDGS_MAX } from '../constants/sdgs.js'
import Opportunity from '../models/Opportunity.js'
import { recordAudit } from '../services/audit.js'
import { isPublic } from '../services/publicNgos.js'
import { publishProblems } from '../services/rolePublishing.js'
import { newFlags, publishFlags, rulesOf, scamFlags } from '../services/roleReview.js'
import { freeRoleSlug } from '../services/roleSlug.js'
import httpError from '../utils/httpError.js'
import { istDateOf } from '../utils/istDate.js'
import { validationError } from '../utils/validation.js'

// An organization's own roles, for its members (docs/MVP_SPEC.md, B6, 2 and 8.5): every role by
// status, writing and publishing a role, and the moves an NGO makes itself. Each change is checked
// against the role's status as it is in the database, and saved with its audit entry in one
// transaction. A draft saved as the NGO types gets no audit entry. Publishing, and editing a live
// role, run the scam checks (6.6): a match sends the role to staff review instead.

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
// The review is read for what the NGO may see of it (reviewNotice), never sent whole.
const ROW_PROJECTION = [...ROW_FIELDS, 'review'].join(' ')

// What a copy keeps: everything the NGO wrote. Status, dates and the address start afresh.
const COPIED_FIELDS = [
  'title',
  'category',
  'sdgs',
  'type',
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
]

// What the posting wizard reads and writes. The closing date goes out as a day in India.
const EDITABLE_FIELDS = COPIED_FIELDS.filter((field) => field !== 'title')

// A role waiting for a moderator, or closed for good, cannot be changed.
const LOCKED_MESSAGES = {
  in_review: 'This role is being checked before it goes live, so it cannot be changed now.',
  closed: 'A closed role cannot be changed. Duplicate it to post it again.',
}

const noSuchRole = () => httpError(404, 'No such role.')
const roleTarget = (role) => ({ kind: 'opportunity', id: role._id })
const invalidMove = (message) => httpError(409, message, { code: 'INVALID_TRANSITION' })

function noStore(res) {
  res.set('Cache-Control', 'no-store')
  return res
}

/**
 * What the NGO sees of a moderator's decision: why a draft was sent back, or a role removed, with
 * the moderator's note. Which rules matched stays with staff. Null for any other role.
 */
function reviewNotice(source) {
  const review = source.review
  const shown = (source.status === 'draft' && review?.decision === 'rejected') || (source.status === 'closed' && review?.decision === 'removed')
  if (!shown) return null
  return { decision: review.decision, reasonCode: review.reasonCode ?? null, note: review.reason ?? null, decidedAt: review.decidedAt ?? null }
}

/** A role as the roles page shows it. Fields the role leaves out are null. */
function toRow(role) {
  const source = typeof role.toObject === 'function' ? role.toObject() : role
  const row = { id: String(source._id) }
  for (const field of ROW_FIELDS) row[field] = source[field] ?? null
  row.review = reviewNotice(source)
  return row
}

/** A new review for a role the scam checks held back, coming from the status `from`. */
function reviewOf(flags, from, now = new Date()) {
  return { flags, from, flaggedAt: now, decision: null, decidedBy: null, decidedAt: null, reasonCode: null, reason: null }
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

/** A role as the posting wizard edits it. Fields the role leaves out are null. */
function toEditable(role) {
  const source = typeof role.toObject === 'function' ? role.toObject() : role
  const view = {
    id: String(source._id),
    title: source.title,
    slug: source.slug,
    status: source.status,
    listed: source.listed,
  }
  for (const field of EDITABLE_FIELDS) view[field] = source[field] ?? null
  view.deadline = source.deadline ? istDateOf(source.deadline) : null
  view.publishedAt = source.publishedAt ?? null
  view.updatedAt = source.updatedAt ?? null
  view.review = reviewNotice(source)
  return view
}

// A place or pay with nothing filled in is left out of the role. An internship's stipend goes with
// its being paid and its credits with its giving credit; its length in months is worked out here
// too, so terms sent again unchanged do not count as a change. A fellowship's terms keep the
// model's order for the same reason.
const CLEANERS = {
  location: (location) =>
    location?.city || location?.state ? { city: location.city || undefined, state: location.state ?? undefined } : undefined,
  pay: (pay) =>
    pay && (pay.min != null || pay.max != null)
      ? { min: pay.min ?? undefined, max: pay.max ?? undefined, period: pay.period }
      : undefined,
  internship: (terms) =>
    terms
      ? {
          paid: terms.paid ?? undefined,
          stipend: terms.paid ? (terms.stipend ?? undefined) : undefined,
          credit: terms.credit,
          credits: terms.credit ? (terms.credits ?? undefined) : undefined,
          duration: terms.duration ?? undefined,
          durationUnit: terms.durationUnit,
          months: terms.duration ? monthsOf(terms.duration, terms.durationUnit) : undefined,
        }
      : undefined,
  fellowship: (terms) =>
    terms
      ? {
          stipend: terms.stipend ?? undefined,
          months: terms.months ?? undefined,
          startDate: terms.startDate ?? undefined,
          openTo: terms.openTo,
        }
      : undefined,
}

/** Sets the fields the wizard sent on the role; null clears a field. Returns the names that changed. */
function applyChanges(role, changes) {
  const before = role.toObject()
  for (const [field, value] of Object.entries(changes)) {
    const clean = CLEANERS[field]
    role.set(field, clean ? clean(value) : (value ?? undefined))
  }
  const after = role.toObject()
  return Object.keys(changes).filter((field) => JSON.stringify(before[field] ?? null) !== JSON.stringify(after[field] ?? null))
}

/** Saves the role only if its status is still the one it was read with. */
async function saveUnmoved(save) {
  try {
    await save()
  } catch (err) {
    if (err instanceof mongoose.Error.DocumentNotFoundError) {
      throw invalidMove('This role changed a moment ago. Reload the page to see it as it is now.')
    }
    throw err
  }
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

/**
 * POST /api/v1/orgs/:orgId/opportunities (member) { title, ...any other field }
 * Starts a draft, which the posting wizard then keeps saving. Returns 201 { opportunity }.
 */
export async function createOpportunity(req, res) {
  const org = req.organization
  const fields = req.valid.body
  const role = new Opportunity({
    slug: await freeRoleSlug(fields.title, org),
    organization: org._id,
    organizationName: org.name,
    status: 'draft',
    listed: false,
    createdBy: req.user.id,
    // It starts with its organization's goals; the wizard sends its own once the NGO picks them.
    sdgs: (org.sdgs ?? []).slice(0, ROLE_SDGS_MAX),
  })
  applyChanges(role, fields)
  await mongoose.connection.transaction(async (session) => {
    await role.save({ session })
    await recordAudit(req, { action: OPPORTUNITY_ACTIONS.create, target: roleTarget(role), data: { title: role.title } }, { session })
  })
  noStore(res).status(201).json({ opportunity: toEditable(role) })
}

/** GET /api/v1/orgs/:orgId/opportunities/:id (member): { opportunity } as the wizard edits it. */
export async function getOrgOpportunity(req, res) {
  const role = await findRole(req)
  noStore(res).json({ opportunity: toEditable(role) })
}

/**
 * PATCH /api/v1/orgs/:orgId/opportunities/:id (member) { ...fields }
 * A draft saves whatever it is given. An open or paused role must still be ready to be live
 * afterwards (B6), and its changes are audited; its address stays the same. If the edit adds
 * something the scam checks match, the role leaves search and waits for staff review (6.6).
 * Returns { opportunity }, whose status says which happened.
 */
export async function updateOpportunity(req, res) {
  const role = await findRole(req)
  if (LOCKED_MESSAGES[role.status]) throw invalidMove(LOCKED_MESSAGES[role.status])
  const before = role.toObject()
  const changed = applyChanges(role, req.valid.body)
  if (changed.length > 0) {
    role.updatedBy = req.user.id
    role.$where = { status: role.status }
    if (role.status === 'draft') {
      await saveUnmoved(() => role.save())
    } else {
      const after = role.toObject()
      const problems = publishProblems(after, { checkDeadline: changed.includes('deadline') })
      if (Object.keys(problems).length > 0) throw validationError(problems)
      const from = role.status
      const flags = newFlags(scamFlags(before), scamFlags(after))
      if (flags.length > 0) role.set({ status: 'in_review', listed: false, review: reviewOf(flags, from) })
      const data = { title: role.title, fields: changed, ...(flags.length > 0 && { from, to: 'in_review', flags: rulesOf(flags) }) }
      await saveUnmoved(() =>
        mongoose.connection.transaction(async (session) => {
          await role.save({ session })
          await recordAudit(req, { action: OPPORTUNITY_ACTIONS.edit, target: roleTarget(role), data }, { session })
        }),
      )
    }
  }
  noStore(res).json({ opportunity: toEditable(role) })
}

/**
 * POST /api/v1/orgs/:orgId/opportunities/:id/publish (member)
 * A draft goes live, if its organization is verified (403 ORG_NOT_VERIFIED otherwise, spec N-04)
 * and it has everything a live role needs (400 with the fields, N-07). If the scam checks match,
 * it waits for staff review instead (N-06). A role never published before gets its address
 * afresh from its title; one sent back from review keeps its address. Returns { opportunity,
 * counts }, whose status is 'open' (N-05) or 'in_review'.
 */
export async function publishOpportunity(req, res) {
  const role = await findRole(req)
  if (role.status !== 'draft') throw invalidMove(LOCKED_MESSAGES[role.status] ?? 'This role is published already.')
  const org = req.organization
  if (!isPublic(org)) {
    throw httpError(403, 'Roles go live once your organization is verified. Your draft is saved, ready for that day.', {
      code: 'ORG_NOT_VERIFIED',
    })
  }
  const problems = publishProblems(role.toObject())
  if (Object.keys(problems).length > 0) throw validationError(problems)
  // The model's own checks, as they will apply to the live role.
  await new Opportunity({ ...role.toObject(), status: 'open' }).validate()

  const flags = await publishFlags(role.toObject())
  const now = new Date()
  const slug = role.publishedAt ? role.slug : await freeRoleSlug(role.title, org, { except: role._id })
  const changes =
    flags.length > 0
      ? { status: 'in_review', listed: false, slug, review: reviewOf(flags, 'draft', now) }
      : { status: 'open', listed: true, slug, publishedAt: role.publishedAt ?? now }
  const moved = await moveRole(req, role, {
    action: OPPORTUNITY_ACTIONS.publish,
    changes,
    data: flags.length > 0 ? { flags: rulesOf(flags) } : {},
  })
  await sendRole(res, req, moved)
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
 * still ahead; otherwise, or when a draft had none, the copy closes 30 days from now. Returns 201 { opportunity, counts }.
 */
export async function duplicateOpportunity(req, res) {
  const role = await findRole(req)
  const org = req.organization
  const source = role.toObject()
  const fields = Object.fromEntries(COPIED_FIELDS.filter((field) => source[field] != null).map((field) => [field, source[field]]))
  const now = Date.now()
  const deadline = role.deadline?.getTime() > now ? role.deadline : new Date(now + COPY_DEADLINE_DAYS * DAY_MS)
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
