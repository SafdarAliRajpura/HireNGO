import { CATEGORIES, JOB_SORTS, JOB_TYPES, WORK_MODES } from '../constants/jobOptions.js'
import Job from '../models/Job.js'
import Ngo from '../models/Ngo.js'
import httpError from '../utils/httpError.js'

const DEFAULT_LIMIT = 12
const MAX_LIMIT = 48
const MAX_QUERY_LENGTH = 100
const MAX_SEARCH_WORDS = 6
const MAX_PAGE = 1000
const RELATED_LIMIT = 3

// Cards need only these NGO fields; the detail page gets the whole NGO.
const NGO_CARD_FIELDS = 'name slug city state verified'
const NGO_DETAIL_FIELDS = '-__v -createdAt -updatedAt'
// The listing leaves out the long text that only the detail page shows.
const LIST_FIELDS = '-description -responsibilities -requirements -benefits -__v -createdAt -updatedAt'

const SORTS = {
  newest: { postedAt: -1, _id: -1 },
  closing: { deadline: 1, _id: 1 },
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Open roles whose deadline has not passed. */
function openFilter() {
  return { status: 'open', deadline: { $gte: new Date() } }
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** A query value that must be one of `allowed`; missing or empty gives undefined. */
function oneOf(value, allowed, name) {
  if (value === undefined || value === '') return undefined
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw httpError(400, `Unknown ${name}. Use one of: ${allowed.join(', ')}.`)
  }
  return value
}

/** A whole number from 1 to max; missing gives the fallback. */
function wholeNumber(value, fallback, name, max) {
  if (value === undefined || value === '') return fallback
  const number = typeof value === 'string' && /^\d{1,6}$/.test(value) ? Number(value) : Number.NaN
  if (!Number.isInteger(number) || number < 1 || number > max) {
    throw httpError(400, `${name} must be a whole number from 1 to ${max}.`)
  }
  return number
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
  if (typeof q !== 'string') throw httpError(400, 'q must be a single search term.')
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
 * GET /api/jobs
 * Query: q (search words), category, type (job | volunteer), mode (on-site | hybrid | remote),
 * sort (newest | closing), page (1 to 1000), limit (1 to 48, default 12).
 * Returns { jobs, total, page, pages, limit }; each job carries a short ngo object.
 */
export async function listJobs(req, res) {
  const { q, category, type, mode, sort, page, limit } = req.query

  const filter = openFilter()
  const chosenCategory = oneOf(category, CATEGORIES, 'category')
  const chosenType = oneOf(type, JOB_TYPES, 'type')
  const chosenMode = oneOf(mode, WORK_MODES, 'mode')
  const chosenSort = oneOf(sort, JOB_SORTS, 'sort') ?? 'newest'
  const pageNumber = wholeNumber(page, 1, 'page', MAX_PAGE)
  const pageSize = wholeNumber(limit, DEFAULT_LIMIT, 'limit', MAX_LIMIT)

  if (chosenCategory) filter.category = chosenCategory
  if (chosenType) filter.type = chosenType
  if (chosenMode) filter.mode = chosenMode
  const search = await searchFilter(q)
  if (search) Object.assign(filter, search)

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .sort(SORTS[chosenSort])
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize)
      .select(LIST_FIELDS)
      .populate('ngo', NGO_CARD_FIELDS)
      .lean(),
    Job.countDocuments(filter),
  ])

  res.json({
    jobs,
    total,
    page: pageNumber,
    pages: Math.max(1, Math.ceil(total / pageSize)),
    limit: pageSize,
  })
}

/**
 * GET /api/jobs/:slug
 * Returns { job, related }: the full job with its NGO (closed roles too, so old links still work)
 * and up to three other open roles in the same cause.
 */
export async function getJob(req, res) {
  const { slug } = req.params
  if (!SLUG.test(slug)) throw httpError(404, 'Job not found.')

  const job = await Job.findOne({ slug })
    .select('-__v -createdAt -updatedAt')
    .populate('ngo', NGO_DETAIL_FIELDS)
    .lean()
  if (!job) throw httpError(404, 'Job not found.')

  const related = await Job.find({ ...openFilter(), category: job.category, _id: { $ne: job._id } })
    .sort(SORTS.newest)
    .limit(RELATED_LIMIT)
    .select(LIST_FIELDS)
    .populate('ngo', NGO_CARD_FIELDS)
    .lean()

  res.json({ job, related })
}
