import { SAMPLE_CREATOR_ID } from '../constants/organizations.js'
import Job from '../models/Job.js'
import Ngo from '../models/Ngo.js'
import Organization from '../models/Organization.js'
import { LIST_FIELDS, NGO_CARD_FIELDS, SORTS, openFilter } from './openJobs.js'

// Public NGO profiles and the directory (docs/MVP_SPEC.md, 8.4). Only verified, active
// organizations have one.
//
// Until roles move to organizations (7.16), the listed roles still belong to the sample NGOs in
// the ngos collection. The seed loads each sample NGO as an organization with the same slug, so
// those organizations, and only those, find their roles through it.

/** The organizations with a public profile. */
export function publicFilter() {
  return { status: 'active', 'verification.status': 'verified' }
}

/** Where the public profile's logo opens, or null without one. */
export function logoUrl(org) {
  return org.logo ? `/api/v1/ngos/${org.slug}/logo` : null
}

const isSample = (org) => String(org.createdBy) === SAMPLE_CREATOR_ID

/** The sample NGOs behind these organizations, as a Map from slug to the NGO's id. */
async function sampleNgoIds(orgs) {
  const slugs = orgs.filter(isSample).map((org) => org.slug)
  if (slugs.length === 0) return new Map()
  const found = await Ngo.find({ slug: { $in: slugs } })
    .select('slug')
    .lean()
  return new Map(found.map((ngo) => [ngo.slug, ngo._id]))
}

/** How many open roles each organization has: a Map from slug to count, 0 when it has none. */
export async function openRoleCounts(orgs) {
  const ids = await sampleNgoIds(orgs)
  const counts = new Map(orgs.map((org) => [org.slug, 0]))
  if (ids.size === 0) return counts

  const slugById = new Map([...ids].map(([slug, id]) => [String(id), slug]))
  const groups = await Job.aggregate([
    { $match: { ...openFilter(), ngo: { $in: [...ids.values()] } } },
    { $group: { _id: '$ngo', count: { $sum: 1 } } },
  ])
  for (const { _id, count } of groups) counts.set(slugById.get(String(_id)), count)
  return counts
}

/** The organization's open roles as cards, newest first, up to `limit`. */
export async function openRolesOf(org, limit) {
  const ngoId = (await sampleNgoIds([org])).get(org.slug)
  if (!ngoId) return []
  return Job.find({ ...openFilter(), ngo: ngoId })
    .sort(SORTS.newest)
    .limit(limit)
    .select(LIST_FIELDS)
    .populate('ngo', NGO_CARD_FIELDS)
    .lean()
}

/** True when the sample NGO with this slug has a public profile, so a role's page can link to it. */
export async function hasPublicProfile(slug) {
  return Boolean(await Organization.exists({ slug, createdBy: SAMPLE_CREATOR_ID, ...publicFilter() }))
}
