import mongoose from 'mongoose'
import { SAVED_ROLES_LIMIT } from '../constants/savedRoles.js'
import Opportunity from '../models/Opportunity.js'
import SavedOpportunity from '../models/SavedOpportunity.js'
import { CARD_FIELDS, closedPageSince, openFilter, organizationCard } from '../services/openRoles.js'
import httpError from '../utils/httpError.js'

// Saved roles for job seekers and volunteers (docs/MVP_SPEC.md, A4, T-12, 6.2 and 8.5).

const ROLE_FIELDS = `${CARD_FIELDS} listed closedAt closedReason`
const ORG_FIELDS = 'name slug city state status verification.status'

const noSuchRole = () => httpError(404, 'There is no open role with this id.')

/**
 * How a saved role stands now, as its public page would show it:
 * - open: listed and before its closing date;
 * - closed: listed but past its closing date, or closed after it was published, in the last 90 days;
 * - unavailable: paused, in review, removed by a moderator, closed over 90 days ago, or its NGO is
 *   suspended. It has no page right now, so the list shows only its title.
 */
export function savedState(role, now = new Date()) {
  const org = role.organization
  if (!org || org.status === 'suspended') return 'unavailable'
  if (role.listed) return role.deadline >= now ? 'open' : 'closed'
  const closedRecently = role.closedAt && role.closedAt >= closedPageSince(now)
  if (role.status === 'closed' && role.publishedAt && role.closedReason !== 'removed' && closedRecently) return 'closed'
  return 'unavailable'
}

/** One saved role as the list shows it: a card while it has a page, its title alone otherwise. */
function toItem(role, savedAt, now) {
  const state = savedState(role, now)
  if (state === 'unavailable') {
    return { _id: role._id, title: role.title, organization: { name: role.organization?.name ?? null }, state, savedAt }
  }
  const card = { ...role, organization: organizationCard(role.organization), state, savedAt }
  delete card.listed
  delete card.closedReason
  return card
}

function roleId(req) {
  const { opportunityId } = req.params
  if (!mongoose.isValidObjectId(opportunityId)) throw noSuchRole()
  return opportunityId
}

const countSaved = (user) => SavedOpportunity.countDocuments({ user })

/**
 * GET /api/v1/me/saved (talent)
 * Every saved role, the latest saved first: { items, total, limit }. Each item has its `state`
 * (open, closed or unavailable) and `savedAt`. A role that no longer exists drops out.
 */
export async function listSaved(req, res) {
  const saved = await SavedOpportunity.find({ user: req.user.id })
    .sort({ createdAt: -1, _id: -1 })
    .limit(SAVED_ROLES_LIMIT)
    .lean()
  const roles = await Opportunity.find({ _id: { $in: saved.map((entry) => entry.opportunity) } })
    .select(ROLE_FIELDS)
    .populate('organization', ORG_FIELDS)
    .lean()
  const byId = new Map(roles.map((role) => [String(role._id), role]))
  const now = new Date()
  const items = saved
    .filter((entry) => byId.has(String(entry.opportunity)))
    .map((entry) => toItem(byId.get(String(entry.opportunity)), entry.createdAt, now))

  res.set('Cache-Control', 'no-store')
  res.json({ items, total: items.length, limit: SAVED_ROLES_LIMIT })
}

/**
 * GET /api/v1/me/saved/ids (talent)
 * The ids of the saved roles, the latest saved first: { ids, total, limit }. The save buttons on
 * cards and role pages read this once, rather than every saved role in full.
 */
export async function listSavedIds(req, res) {
  const saved = await SavedOpportunity.find({ user: req.user.id }, 'opportunity')
    .sort({ createdAt: -1, _id: -1 })
    .limit(SAVED_ROLES_LIMIT)
    .lean()
  const ids = saved.map((entry) => String(entry.opportunity))

  res.set('Cache-Control', 'no-store')
  res.json({ ids, total: ids.length, limit: SAVED_ROLES_LIMIT })
}

/**
 * PUT /api/v1/me/saved/:opportunityId (talent)
 * Saves an open role, and is safe to repeat: a role already saved stays saved even after it
 * closes. A role that is not open gets 404, and a full list 409 SAVED_LIMIT.
 * Returns { saved: true, id, total }.
 */
export async function saveRole(req, res) {
  const id = roleId(req)
  const user = req.user.id

  if (!(await SavedOpportunity.exists({ user, opportunity: id }))) {
    if (!(await Opportunity.exists({ _id: id, ...openFilter() }))) throw noSuchRole()
    if ((await countSaved(user)) >= SAVED_ROLES_LIMIT) {
      throw httpError(409, `You can save up to ${SAVED_ROLES_LIMIT} roles. Remove one to save this role.`, {
        code: 'SAVED_LIMIT',
      })
    }
    try {
      await SavedOpportunity.create({ user, opportunity: id })
    } catch (error) {
      // Saved twice at once: the other request saved it.
      if (error.code !== 11000) throw error
    }
  }

  res.json({ saved: true, id, total: await countSaved(user) })
}

/**
 * DELETE /api/v1/me/saved/:opportunityId (talent)
 * Unsaves a role, and is safe to repeat. Returns { saved: false, id, total }.
 */
export async function unsaveRole(req, res) {
  const id = roleId(req)
  const user = req.user.id
  await SavedOpportunity.deleteOne({ user, opportunity: id })
  res.json({ saved: false, id, total: await countSaved(user) })
}
