import { FELLOWSHIP_DURATION_BANDS } from '../constants/fellowships.js'
import { DEFAULT_LIMIT } from '../constants/paging.js'
import { findRolePage, listingFilter, pageOfRoleCards } from '../services/openRoles.js'
import httpError from '../utils/httpError.js'
import { istDateOf } from '../utils/istDate.js'

// Fellowships (docs/MVP_SPEC.md, 7.6 and 8.5): open roles whose type is 'fellowship', with their
// stipend, length, cohort start and who can apply (models/Fellowship.js). They are listed with
// every other role at /api/v1/opportunities too; this API adds the filters only fellowships have.

const TYPE = 'fellowship'

/** The day in India `months` calendar months from now, as "2027-04-29". */
function dayInMonths(months, now = new Date()) {
  const date = new Date(now)
  date.setUTCMonth(date.getUTCMonth() + months)
  return istDateOf(date)
}

/**
 * GET /api/v1/fellowships
 * Query (checked by listFellowshipsQuery): q, category, sdg, state, city, commitment, mode, sort,
 * page and limit, as for GET /api/v1/opportunities; stipend (the least monthly stipend in rupees,
 * as in ?stipend=20000), duration (6-12 | 13-18 | 19-24, in months), starts (3 | 6: the cohort
 * starts within that many months) and openTo (students | graduates | postgraduates |
 * professionals). Returns { items, total, page, pages, limit }; each fellowship carries its terms.
 */
export async function listFellowships(req, res) {
  const { stipend, duration, starts, openTo, sort = 'newest', page = 1, limit = DEFAULT_LIMIT, ...query } = req.valid.query

  const filter = listingFilter({ ...query, type: TYPE })
  if (stipend) filter['fellowship.stipend'] = { $gte: stipend }
  if (duration) {
    const { min, max } = FELLOWSHIP_DURATION_BANDS[duration]
    filter['fellowship.months'] = { $gte: min, $lte: max }
  }
  // Days written as YYYY-MM-DD sort as text in date order.
  if (starts) filter['fellowship.startDate'] = { $lte: dayInMonths(Number(starts)) }
  if (openTo) filter['fellowship.openTo'] = openTo

  res.json(await pageOfRoleCards(filter, { sort, page, limit }))
}

/**
 * GET /api/v1/fellowships/:slug
 * Returns { opportunity, related }, as GET /api/v1/opportunities/:slug does, for a fellowship
 * only; the related roles are other open fellowships in the same cause. 404 for any other role.
 */
export async function getFellowship(req, res) {
  const found = await findRolePage(req.params.slug, { type: TYPE })
  if (!found) throw httpError(404, 'There is no fellowship at this address.')
  res.json(found)
}
