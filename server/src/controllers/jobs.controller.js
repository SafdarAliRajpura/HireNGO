import { DEFAULT_LIMIT } from '../constants/paging.js'
import Job from '../models/Job.js'
import Ngo from '../models/Ngo.js'
import {
  LIST_FIELDS,
  NGO_CARD_FIELDS,
  SORTS,
  categoryFilter,
  findJobCards,
  openFilter,
} from '../services/openJobs.js'
import { hasPublicProfile } from '../services/publicNgos.js'
import httpError from '../utils/httpError.js'

const MAX_QUERY_LENGTH = 100
const MAX_SEARCH_WORDS = 6
const RELATED_LIMIT = 3

// A role's own page gets the whole NGO; cards get NGO_CARD_FIELDS.
const NGO_DETAIL_FIELDS = '-__v -createdAt -updatedAt'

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
async function searchFilter(q) {
  if (q === undefined) return undefined
  const words = q
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_SEARCH_WORDS)
  if (words.length === 0) return undefined

  const clauses = await Promise.all(
    words.map(async (word) => {
      // Matches from the start of a word, so "art" finds "Art Mentor" but not "part-time".
      const pattern = new RegExp(`\\b${escapeRegExp(stem(word))}`, 'i')
      const ngoIds = await Ngo.find({ name: pattern }).distinct('_id')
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
          { ngo: { $in: ngoIds } },
        ],
      }
    }),
  )
  return { $and: clauses }
}

/**
 * GET /api/v1/jobs
 * Query (checked by listJobsQuery): q (search words), category (one or more causes, repeated:
 * ?category=education&category=healthcare), city (one city, any case), type (job | volunteer),
 * mode (on-site | hybrid | remote), sort (newest | closing), page (1 to 1000), limit (1 to 48, default 12).
 * Returns { items, total, page, pages, limit }; each job carries a short ngo object.
 */
export async function listJobs(req, res) {
  const { q, category, city, type, mode, sort = 'newest', page: pageNumber = 1, limit: pageSize = DEFAULT_LIMIT } =
    req.valid.query

  const filter = openFilter()
  if (category?.length) filter.category = categoryFilter(category)
  // The whole name, ignoring case: "pune" finds Pune but "Pun" does not.
  if (city) filter['location.city'] = new RegExp(`^${escapeRegExp(city)}$`, 'i')
  if (type) filter.type = type
  if (mode) filter.mode = mode
  const search = await searchFilter(q)
  if (search) Object.assign(filter, search)

  const { items, total } = await findJobCards(filter, { sort, skip: (pageNumber - 1) * pageSize, limit: pageSize })

  res.json({
    items,
    total,
    page: pageNumber,
    pages: Math.max(1, Math.ceil(total / pageSize)),
    limit: pageSize,
  })
}

/**
 * GET /api/v1/jobs/cities
 * Returns { cities }: the cities that have open roles, A to Z, each once whatever its case.
 * The listing's city filter offers these. Remote roles have no city, so they add none.
 */
export async function listCities(req, res) {
  const names = await Job.distinct('location.city', openFilter())
  const seen = new Set()
  const cities = names
    .filter((name) => typeof name === 'string' && name.trim())
    .map((name) => name.trim())
    .sort((a, b) => a.localeCompare(b, 'en-IN'))
    .filter((name) => {
      const key = name.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  res.json({ cities })
}

/**
 * GET /api/v1/jobs/:slug
 * Returns { job, related }: the full job with its NGO (closed roles too, so old links still work)
 * and up to three other open roles in the same cause. job.ngo.profile is true when the NGO has a
 * public profile at /ngos/:slug.
 */
export async function getJob(req, res) {
  const { slug } = req.params
  if (!SLUG.test(slug)) throw httpError(404, 'Job not found.')

  const job = await Job.findOne({ slug })
    .select('-__v -createdAt -updatedAt')
    .populate('ngo', NGO_DETAIL_FIELDS)
    .lean()
  if (!job) throw httpError(404, 'Job not found.')

  const [related, profile] = await Promise.all([
    Job.find({ ...openFilter(), category: job.category, _id: { $ne: job._id } })
      .sort(SORTS.newest)
      .limit(RELATED_LIMIT)
      .select(LIST_FIELDS)
      .populate('ngo', NGO_CARD_FIELDS)
      .lean(),
    job.ngo ? hasPublicProfile(job.ngo.slug) : false,
  ])

  res.json({ job: { ...job, ngo: job.ngo && { ...job.ngo, profile } }, related })
}
