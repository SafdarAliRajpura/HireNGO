import { DEFAULT_LIMIT } from '../constants/paging.js'
import Opportunity from '../models/Opportunity.js'
import { findRolePage, listingFilter, openFilter, pageOfRoleCards } from '../services/openRoles.js'
import httpError from '../utils/httpError.js'

/**
 * GET /api/v1/opportunities
 * Query (checked by listOpportunitiesQuery): q (search words), category (one or more causes, repeated:
 * ?category=education&category=healthcare), sdg (a UN goal, by number: ?sdg=4), state (a state or
 * union territory, as written in constants/places.js), city (one city, any case), type (job |
 * volunteer | internship), commitment (full-time | part-time | contract | flexible), mode (on-site |
 * hybrid | remote), sort (newest | closing, the nearest deadline first), page (1 to 1000), limit
 * (1 to 48, default 12). Returns { items, total, page, pages, limit }; each role carries a short
 * organization object and its UN goals, and an internship its terms.
 */
export async function listOpportunities(req, res) {
  const { sort = 'newest', page = 1, limit = DEFAULT_LIMIT, ...query } = req.valid.query
  res.json(await pageOfRoleCards(listingFilter(query), { sort, page, limit }))
}

/** The places in `names` A to Z, each once whatever its case, without blanks. */
function placeList(names) {
  const seen = new Set()
  return names
    .filter((name) => typeof name === 'string' && name.trim())
    .map((name) => name.trim())
    .sort((a, b) => a.localeCompare(b, 'en-IN'))
    .filter((name) => {
      const key = name.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

/** Open roles, or only those of one type. */
function placeFilter(type) {
  const filter = openFilter()
  if (type) filter.type = type
  return filter
}

/**
 * GET /api/v1/opportunities/cities?state=&type=
 * Returns { cities }: the cities that have open roles, A to Z, each once whatever its case; with
 * state, only that state's, and with type, only roles of that type (the internships listing asks
 * for type=internship). The listing's city filter offers these. Remote roles have no city, so
 * they add none.
 */
export async function listCities(req, res) {
  const { state, type } = req.valid.query
  const filter = placeFilter(type)
  if (state) filter['location.state'] = state
  res.json({ cities: placeList(await Opportunity.distinct('location.city', filter)) })
}

/**
 * GET /api/v1/opportunities/states?type=
 * Returns { states }: the states and union territories that have open roles (of one type, with
 * type), A to Z, for the listing's state filter.
 */
export async function listStates(req, res) {
  res.json({ states: placeList(await Opportunity.distinct('location.state', placeFilter(req.valid.query.type))) })
}

const notFound = () => httpError(404, 'There is no role at this address.')

/**
 * GET /api/v1/opportunities/:slug
 * Returns { opportunity, related }: the full role with its organization and up to three other
 * open roles in the same cause. opportunity.organization.profile is true when the NGO has a
 * public profile at /ngos/:slug. A closed role comes with status 'closed', closedAt and closedReason.
 * A role's page shows while it is listed and for 90 days after it closed; 404 otherwise.
 */
export async function getOpportunity(req, res) {
  const found = await findRolePage(req.params.slug)
  if (!found) throw notFound()
  res.json(found)
}
