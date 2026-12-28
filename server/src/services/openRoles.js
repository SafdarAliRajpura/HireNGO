import { CLOSED_PAGE_DAYS } from '../constants/jobOptions.js'
import Opportunity from '../models/Opportunity.js'

// Listing open roles, shared by the jobs listing, the related roles on a role's page, the NGO
// profiles and the talent home's "Roles for you".

// What a card shows of a role: the long text, the apply address and everything internal stay out.
export const CARD_FIELDS =
  'title slug organization category sdgs type commitment hoursPerWeek mode location pay summary skills openings publishedAt deadline status'
// What a card shows of the organization. Its staff contact never leaves the server.
const ORG_CARD_FIELDS = 'name slug city state verification.status'

export const SORTS = {
  newest: { publishedAt: -1, _id: -1 },
  closing: { deadline: 1, _id: 1 },
}

/** Listed roles whose deadline has not passed. */
export function openFilter() {
  return { listed: true, deadline: { $gte: new Date() } }
}

const DAY_MS = 24 * 60 * 60 * 1000

/** A closed role keeps its public page while it closed after this moment: 90 days before now. */
export function closedPageSince(now = Date.now()) {
  return new Date(Number(now) - CLOSED_PAGE_DAYS * DAY_MS)
}

/** One cause as it is, several as $in, so a single cause keeps its simple query. */
export function categoryFilter(categories) {
  return categories.length === 1 ? categories[0] : { $in: categories }
}

/** The organization behind a role, as a card shows it: { name, slug, city, state, verified }. */
export function organizationCard(org) {
  if (!org) return null
  return {
    name: org.name,
    slug: org.slug,
    city: org.city,
    state: org.state,
    verified: org.verification?.status === 'verified',
  }
}

/**
 * A page of roles matching filter (start from openFilter()), as cards with their organization,
 * and how many match in all: { items, total }.
 */
export async function findRoleCards(filter, { sort = 'newest', skip = 0, limit }) {
  const [roles, total] = await Promise.all([
    Opportunity.find(filter)
      .sort(SORTS[sort])
      .skip(skip)
      .limit(limit)
      .select(CARD_FIELDS)
      .populate('organization', ORG_CARD_FIELDS)
      .lean(),
    Opportunity.countDocuments(filter),
  ])
  const items = roles.map((role) => ({ ...role, organization: organizationCard(role.organization) }))
  return { items, total }
}
