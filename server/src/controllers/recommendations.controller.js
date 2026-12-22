import { JOB_TYPES } from '../constants/jobOptions.js'
import { RECOMMENDED_ROLES } from '../constants/talentProfile.js'
import TalentProfile from '../models/TalentProfile.js'
import { categoryFilter, findRoleCards, openFilter } from '../services/openRoles.js'

/**
 * GET /api/v1/me/recommendations (talent)
 * "Roles for you" (docs/MVP_SPEC.md, A2 and T-04): open roles in the person's causes and of the
 * kind they want, newest first, up to six. With no causes every cause counts; with both kinds
 * (or none) both count. Returns { items, total, filters }, where filters ({ causes, type }) are
 * the listing filters that show all of them, for a "See all" link.
 */
export async function getRecommendations(req, res) {
  const profile = await TalentProfile.findOne({ user: req.user.id }, 'causes intents').lean()
  const causes = profile?.causes ?? []
  const kinds = (profile?.intents ?? []).filter((intent) => JOB_TYPES.includes(intent))
  const type = kinds.length === 1 ? kinds[0] : null

  const filter = openFilter()
  if (causes.length > 0) filter.category = categoryFilter(causes)
  if (type) filter.type = type
  const { items, total } = await findRoleCards(filter, { limit: RECOMMENDED_ROLES })

  res.set('Cache-Control', 'no-store')
  res.json({ items, total, filters: { causes, type } })
}
