import { DEFAULT_LIMIT } from '../constants/paging.js'
import Opportunity from '../models/Opportunity.js'
import {
  CARD_FIELDS,
  categoryFilter,
  closedPageSince,
  findRoleCards,
  openFilter,
  organizationCard,
} from '../services/openRoles.js'
import { isPublic } from '../services/publicNgos.js'
import httpError from '../utils/httpError.js'

const MAX_QUERY_LENGTH = 100
const MAX_SEARCH_WORDS = 6
const RELATED_LIMIT = 3

// A role's own page adds its long text, how to apply and how it closed to what a card shows.
const DETAIL_FIELDS = `${CARD_FIELDS} description responsibilities requirements benefits requiresCv applyEmail closedAt closedReason`
// And the organization's public facts, never its staff contact.
const ORG_DETAIL_FIELDS = 'name slug description city state foundedYear causes status verification.status'

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * A rough stem, so "teacher", "teachers" and "teaching" all search for "teach".
 * Short words are left alone so "art" or "law" stay precise.
 */
const ENDINGS = [
  { ending: 'ers', keep: 4 },
  { ending: 'ing', keep: 4 },
  { ending: 'er', keep: 4 },
  { ending: 's', keep: 3 },
]

function stem(word) {
  if (word.endsWith('ss')) return word
  const match = ENDINGS.find(({ ending, keep }) => word.endsWith(ending) && word.length - ending.length >= keep)
  return match ? word.slice(0, -match.ending.length) : word
}

/**
 * Every word must appear somewhere in the role: its title, summary, skills, cause, type
 * (job or volunteer), work mode, commitment, city, state or NGO name, at the start of a word.
 * So "teacher pune" finds a teaching role in Pune and "remote volunteer" finds remote
 * volunteer openings. Case is ignored.
 */
function searchFilter(q) {
  if (q === undefined) return undefined
  const words = q
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_SEARCH_WORDS)
  if (words.length === 0) return undefined

  const clauses = words.map((word) => {
    // Matches from the start of a word, so "art" finds "Art Mentor" but not "part-time".
    const pattern = new RegExp(`\\b${escapeRegExp(stem(word))}`, 'i')
    return {
      $or: [
        { title: pattern },
        { summary: pattern },
        { skills: pattern },
        { category: pattern },
        { type: pattern },
        { mode: pattern },
        { commitment: pattern },
        { 'location.city': pattern },
        { 'location.state': pattern },
        { organizationName: pattern },
      ],
    }
  })
  return { $and: clauses }
}

/** The whole city name, ignoring case: "pune" finds Pune but "Pun" does not. */
const cityPattern = (city) => new RegExp(`^${escapeRegExp(city)}$`, 'i')

/**
 * GET /api/v1/opportunities
 * Query (checked by listOpportunitiesQuery): q (search words), category (one or more causes, repeated:
 * ?category=education&category=healthcare), sdg (a UN goal, by number: ?sdg=4), state (a state or
 * union territory, as written in constants/places.js), city (one city, any case), type (job |
 * volunteer), commitment (full-time | part-time | contract | internship | flexible), mode (on-site |
 * hybrid | remote), sort (newest | closing, the nearest deadline first), page (1 to 1000), limit
 * (1 to 48, default 12). Returns { items, total, page, pages, limit }; each role carries a short
 * organization object and its UN goals.
 */
export async function listOpportunities(req, res) {
  const {
    q,
    category,
    sdg,
    state,
    city,
    type,
    commitment,
    mode,
    sort = 'newest',
    page: pageNumber = 1,
    limit: pageSize = DEFAULT_LIMIT,
  } = req.valid.query

  const filter = openFilter()
  if (category?.length) filter.category = categoryFilter(category)
  if (sdg) filter.sdgs = sdg
  // Remote roles may have no place, so a state or a city leaves them out.
  if (state) filter['location.state'] = state
  if (city) filter['location.city'] = cityPattern(city)
  if (type) filter.type = type
  if (commitment) filter.commitment = commitment
  if (mode) filter.mode = mode
  const search = searchFilter(q)
  if (search) Object.assign(filter, search)

  const { items, total } = await findRoleCards(filter, { sort, skip: (pageNumber - 1) * pageSize, limit: pageSize })

  res.json({
    items,
    total,
    page: pageNumber,
    pages: Math.max(1, Math.ceil(total / pageSize)),
    limit: pageSize,
  })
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

/**
 * GET /api/v1/opportunities/cities?state=
 * Returns { cities }: the cities that have open roles, A to Z, each once whatever its case; with
 * state, only that state's. The listing's city filter offers these. Remote roles have no city, so
 * they add none.
 */
export async function listCities(req, res) {
  const filter = openFilter()
  if (req.valid.query.state) filter['location.state'] = req.valid.query.state
  res.json({ cities: placeList(await Opportunity.distinct('location.city', filter)) })
}

/**
 * GET /api/v1/opportunities/states
 * Returns { states }: the states and union territories that have open roles, A to Z, for the
 * listing's state filter.
 */
export async function listStates(req, res) {
  res.json({ states: placeList(await Opportunity.distinct('location.state', openFilter())) })
}

const notFound = () => httpError(404, 'There is no role at this address.')

/**
 * A role's page shows while it is listed, and for 90 days after it closed, so old links still work
 * and lead on to similar roles. A draft, a role in review, one whose organization is suspended and
 * one a moderator removed do not show.
 */
function onShow() {
  return {
    $or: [
      { listed: true },
      {
        status: 'closed',
        publishedAt: { $ne: null },
        closedReason: { $ne: 'removed' },
        closedAt: { $gte: closedPageSince() },
      },
    ],
  }
}

/**
 * GET /api/v1/opportunities/:slug
 * Returns { opportunity, related }: the full role with its organization and up to three other
 * open roles in the same cause. opportunity.organization.profile is true when the NGO has a
 * public profile at /ngos/:slug. A closed role comes with status 'closed', closedAt and closedReason.
 */
export async function getOpportunity(req, res) {
  const { slug } = req.params
  if (!SLUG.test(slug)) throw notFound()

  const role = await Opportunity.findOne({ slug, ...onShow() })
    .select(DETAIL_FIELDS)
    .populate('organization', ORG_DETAIL_FIELDS)
    .lean()
  const org = role?.organization
  if (!org || org.status === 'suspended') throw notFound()

  const { items: related } = await findRoleCards(
    { ...openFilter(), category: role.category, _id: { $ne: role._id } },
    { limit: RELATED_LIMIT },
  )
  const organization = {
    ...organizationCard(org),
    description: org.description,
    foundedYear: org.foundedYear ?? null,
    causes: org.causes ?? [],
    profile: isPublic(org),
  }

  res.json({ opportunity: { ...role, organization }, related })
}
