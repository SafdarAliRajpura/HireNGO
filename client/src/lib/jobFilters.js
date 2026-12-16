// The listing keeps its filters in the URL (?q=&category=&type=&mode=&sort=&page=), so a
// search can be shared, bookmarked and restored with the back button.
import { categories } from '../data/categories.js'
import { JOBS_PER_PAGE, jobSorts, jobTypes, workModes } from '../data/jobOptions.js'

const ALLOWED = {
  category: categories.map((category) => category.id),
  type: jobTypes.map((type) => type.id),
  mode: workModes.map((mode) => mode.id),
  sort: jobSorts.map((sort) => sort.id),
}
const DEFAULT_SORT = jobSorts[0].id
const MAX_QUERY_LENGTH = 100

function pick(value, allowed) {
  return allowed.includes(value) ? value : ''
}

/** Reads the filters from URL search params, dropping anything unknown. */
export function readFilters(searchParams) {
  const page = Number.parseInt(searchParams.get('page') ?? '', 10)
  return {
    q: (searchParams.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH),
    category: pick(searchParams.get('category'), ALLOWED.category),
    type: pick(searchParams.get('type'), ALLOWED.type),
    mode: pick(searchParams.get('mode'), ALLOWED.mode),
    sort: pick(searchParams.get('sort'), ALLOWED.sort) || DEFAULT_SORT,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

/** The URL search params for a set of filters, leaving out defaults so URLs stay short. */
export function toSearchParams(filters) {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.category) params.set('category', filters.category)
  if (filters.type) params.set('type', filters.type)
  if (filters.mode) params.set('mode', filters.mode)
  if (filters.sort && filters.sort !== DEFAULT_SORT) params.set('sort', filters.sort)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

/** The API path for a set of filters. */
export function toApiPath(filters) {
  const params = toSearchParams(filters)
  params.set('limit', String(JOBS_PER_PAGE))
  return `/jobs?${params}`
}

/** True when any filter other than the sort order is set. */
export function hasActiveFilters(filters) {
  return Boolean(filters.q || filters.category || filters.type || filters.mode)
}
