import Opportunity from '../models/Opportunity.js'
import { findRoleCards, openFilter } from './openRoles.js'

// Public NGO profiles and the directory (docs/MVP_SPEC.md, 8.4). Only verified, active
// organizations have one.

/** The organizations with a public profile. */
export function publicFilter() {
  return { status: 'active', 'verification.status': 'verified' }
}

/** True when the organization has a public profile: the same test as publicFilter(). */
export function isPublic(org) {
  return org.status === 'active' && org.verification?.status === 'verified'
}

/** Where the public profile's logo opens, or null without one. */
export function logoUrl(org) {
  return org.logo ? `/api/v1/ngos/${org.slug}/logo` : null
}

/** How many open roles each organization has: a Map from slug to count, 0 when it has none. */
export async function openRoleCounts(orgs) {
  const counts = new Map(orgs.map((org) => [org.slug, 0]))
  if (orgs.length === 0) return counts

  const slugById = new Map(orgs.map((org) => [String(org._id), org.slug]))
  const groups = await Opportunity.aggregate([
    { $match: { ...openFilter(), organization: { $in: orgs.map((org) => org._id) } } },
    { $group: { _id: '$organization', count: { $sum: 1 } } },
  ])
  for (const { _id, count } of groups) counts.set(slugById.get(String(_id)), count)
  return counts
}

/** The organization's open roles as cards, newest first, up to `limit`. */
export async function openRolesOf(org, limit) {
  const { items } = await findRoleCards({ ...openFilter(), organization: org._id }, { limit })
  return items
}
