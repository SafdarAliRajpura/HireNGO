import { DEFAULT_LIMIT } from '../constants/paging.js'
import { SOCIAL_NETWORK_IDS } from '../constants/organizations.js'
import File from '../models/File.js'
import Organization from '../models/Organization.js'
import { fileLink } from '../services/files.js'
import { logoUrl, openRoleCounts, openRolesOf, publicFilter } from '../services/publicNgos.js'
import httpError from '../utils/httpError.js'

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAX_QUERY_LENGTH = 100
const MAX_SEARCH_WORDS = 6
// A profile lists every open role, up to this many.
const PROFILE_ROLES_LIMIT = 24
// Names sort as people read them: "aarohan" next to "Aasha", not after every capital.
const BY_NAME = { locale: 'en', strength: 2 }
// A logo link works for five minutes, so the browser may reuse the redirect for four.
const LOGO_CACHE = 'public, max-age=240'

const notFound = () => httpError(404, 'There is no NGO profile at this address.', { code: 'NGO_NOT_FOUND' })

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Every word must start a word somewhere in the NGO's name, mission, description, city or
 * state, so "pune education" finds an education NGO in Pune. Case is ignored.
 */
function searchClauses(q) {
  const words = (q ?? '')
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_SEARCH_WORDS)
  return words.map((word) => {
    const pattern = new RegExp(`\\b${escapeRegExp(word)}`, 'i')
    return {
      $or: [{ name: pattern }, { mission: pattern }, { description: pattern }, { city: pattern }, { state: pattern }],
    }
  })
}

/** An NGO in the directory. The staff contact and verification details never show. */
function cardView(org, openRoles) {
  return {
    slug: org.slug,
    name: org.name,
    city: org.city,
    state: org.state,
    causes: org.causes ?? [],
    sdgs: org.sdgs ?? [],
    mission: org.mission ?? '',
    description: org.description,
    badges: org.badges ?? [],
    logoUrl: logoUrl(org),
    openRoles,
  }
}

/** The public profile: the directory card and the rest of what the NGO chose to show. */
function profileView(org, openRoles) {
  return {
    ...cardView(org, openRoles),
    legalType: org.legalType,
    foundedYear: org.foundedYear ?? null,
    impact: (org.impact ?? []).map(({ value, label }) => ({ value, label })),
    statesServed: org.statesServed ?? [],
    website: org.website ?? '',
    social: Object.fromEntries(SOCIAL_NETWORK_IDS.map((network) => [network, org.social?.[network] ?? ''])),
  }
}

/**
 * GET /api/v1/ngos (public)
 * Query (checked by listNgosQuery): q (search words), category (one or more causes, repeated),
 * sdg (a UN goal it works towards, by number), state (where it is based or works), page, limit
 * (default 12).
 * Returns { items, total, page, pages, limit }: verified, active NGOs by name.
 */
export async function listNgos(req, res) {
  const { q, category, sdg, state, page = 1, limit = DEFAULT_LIMIT } = req.valid.query

  const and = searchClauses(q)
  if (category?.length) and.push({ causes: { $in: category } })
  if (sdg) and.push({ sdgs: sdg })
  if (state) and.push({ $or: [{ state }, { statesServed: state }] })
  const filter = { ...publicFilter(), ...(and.length > 0 && { $and: and }) }

  const [orgs, total] = await Promise.all([
    Organization.find(filter)
      .collation(BY_NAME)
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Organization.countDocuments(filter),
  ])
  const counts = await openRoleCounts(orgs)

  res.json({
    items: orgs.map((org) => cardView(org, counts.get(org.slug))),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    limit,
  })
}

/**
 * GET /api/v1/ngos/:slug (public)
 * Returns { ngo, roles }: the profile and its open roles, newest first. 404 NGO_NOT_FOUND unless
 * the NGO is verified and active.
 */
export async function getNgo(req, res) {
  const { slug } = req.params
  if (!SLUG.test(slug)) throw notFound()

  const org = await Organization.findOne({ slug, ...publicFilter() }).lean()
  if (!org) throw notFound()
  const roles = await openRolesOf(org, PROFILE_ROLES_LIMIT)

  res.json({ ngo: profileView(org, roles.length), roles })
}

/**
 * GET /api/v1/ngos/:slug/logo (public)
 * Redirects to a five-minute link to the logo of a verified, active NGO; 404 otherwise.
 */
export async function openNgoLogo(req, res) {
  const { slug } = req.params
  const org = SLUG.test(slug) ? await Organization.findOne({ slug, ...publicFilter() }).select('logo').lean() : null
  const file = org?.logo ? await File.findById(org.logo).lean() : null
  if (!file) throw httpError(404, 'This NGO has no logo.')

  const { url } = await fileLink(file)
  res.set('Cache-Control', LOGO_CACHE)
  res.redirect(302, url)
}
