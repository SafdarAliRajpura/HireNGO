import { DURATION_BANDS } from '../constants/internships.js'
import { DEFAULT_LIMIT } from '../constants/paging.js'
import { findRolePage, listingFilter, pageOfRoleCards } from '../services/openRoles.js'
import httpError from '../utils/httpError.js'

// Internships (docs/MVP_SPEC.md, 7.6 and 8.5): open roles whose type is 'internship', with their
// stipend, length and academic credit (models/Internship.js). They are listed with every other
// role at /api/v1/opportunities too; this API adds the filters only internships have.

const TYPE = 'internship'

/**
 * GET /api/v1/internships
 * Query (checked by listInternshipsQuery): q, category, sdg, state, city, commitment, mode, sort,
 * page and limit, as for GET /api/v1/opportunities; stipend (paid | unpaid | the least monthly
 * stipend in rupees, as in ?stipend=10000), credit (yes: only internships that offer academic
 * credit) and duration (up-to-1 | 1-3 | 3-6 | 6-12, in months; a length in weeks counts as its
 * months). Returns { items, total, page, pages, limit }; each internship carries its terms.
 */
export async function listInternships(req, res) {
  const { stipend, credit, duration, sort = 'newest', page = 1, limit = DEFAULT_LIMIT, ...query } = req.valid.query

  const filter = listingFilter({ ...query, type: TYPE })
  if (stipend === 'unpaid') filter['internship.paid'] = false
  else if (stipend) filter['internship.paid'] = true
  if (typeof stipend === 'number') filter['internship.stipend'] = { $gte: stipend }
  if (credit) filter['internship.credit'] = true
  if (duration) {
    const { over, upTo } = DURATION_BANDS[duration]
    filter['internship.months'] = { $gt: over, $lte: upTo }
  }

  res.json(await pageOfRoleCards(filter, { sort, page, limit }))
}

/**
 * GET /api/v1/internships/:slug
 * Returns { opportunity, related }, as GET /api/v1/opportunities/:slug does, for an internship
 * only; the related roles are other open internships in the same cause. 404 for any other role.
 */
export async function getInternship(req, res) {
  const found = await findRolePage(req.params.slug, { type: TYPE })
  if (!found) throw httpError(404, 'There is no internship at this address.')
  res.json(found)
}
