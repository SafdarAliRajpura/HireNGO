import { CLOSED_PAGE_DAYS } from '../constants/jobOptions.js'
import Opportunity from '../models/Opportunity.js'
import { isPublic } from './publicNgos.js'

// Listing open roles, shared by the jobs, internships and fellowships listings, the related roles
// on a role's page, the NGO profiles and the talent home's "Roles for you"; and a role's own page.

// What a card shows of a role: the long text, the apply address and everything internal stay out.
export const CARD_FIELDS =
  'title slug organization category sdgs type commitment hoursPerWeek mode location pay internship fellowship summary skills openings publishedAt deadline status'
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

/** { items, total, page, pages, limit }: page `page` of the roles matching filter, as cards. */
export async function pageOfRoleCards(filter, { sort = 'newest', page = 1, limit }) {
  const { items, total } = await findRoleCards(filter, { sort, skip: (page - 1) * limit, limit })
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)), limit }
}

// Search

const MAX_QUERY_LENGTH = 100
const MAX_SEARCH_WORDS = 6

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
 * (job, volunteer, internship or fellowship), work mode, commitment, city, state or NGO name, at the start of
 * a word. So "teacher pune" finds a teaching role in Pune and "remote volunteer" finds remote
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
 * The open roles a listing's query asks for: search words, causes, a UN goal, a state, a city, a
 * type, a commitment and a work mode, each optional. Start a listing's own filters from it.
 */
export function listingFilter({ q, category, sdg, state, city, type, commitment, mode } = {}) {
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
  return filter
}

// A role's own page

const RELATED_LIMIT = 3
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
// A role's page adds its long text, how to apply and how it closed to what a card shows.
const DETAIL_FIELDS = `${CARD_FIELDS} description responsibilities requirements benefits requiresCv applyEmail closedAt closedReason`
// And the organization's public facts, never its staff contact.
const ORG_DETAIL_FIELDS = 'name slug description city state foundedYear causes status verification.status'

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
 * { opportunity, related } for the role at `slug` while its page shows, or null (also for a slug
 * no role could have): the full role with
 * its organization, and up to three other open roles in the same cause. With type, only a role of
 * that type, and related roles of the same type. opportunity.organization.profile is true when the
 * NGO has a public profile at /ngos/:slug.
 */
export async function findRolePage(slug, { type } = {}) {
  if (!SLUG.test(slug)) return null
  const role = await Opportunity.findOne({ slug, ...(type && { type }), ...onShow() })
    .select(DETAIL_FIELDS)
    .populate('organization', ORG_DETAIL_FIELDS)
    .lean()
  const org = role?.organization
  if (!org || org.status === 'suspended') return null

  const { items: related } = await findRoleCards(
    { ...openFilter(), category: role.category, ...(type && { type }), _id: { $ne: role._id } },
    { limit: RELATED_LIMIT },
  )
  const organization = {
    ...organizationCard(org),
    description: org.description,
    foundedYear: org.foundedYear ?? null,
    causes: org.causes ?? [],
    profile: isPublic(org),
  }
  return { opportunity: { ...role, organization }, related }
}
