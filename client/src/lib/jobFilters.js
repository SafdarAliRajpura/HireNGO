// The listing keeps its filters in the URL (?q=&category=&type=&mode=&sort=&page=), so a
// search can be shared, bookmarked and restored with the back button. Several causes repeat
// the category param (?category=education&category=healthcare).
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

/** The known cause ids among `ids`, once each, in the order the causes are listed. */
export function pickCauses(ids) {
  return ALLOWED.category.filter((id) => ids.includes(id))
}

/** Reads the filters from URL search params, dropping anything unknown. category is a list. */
export function readFilters(searchParams) {
  const page = Number.parseInt(searchParams.get('page') ?? '', 10)
  return {
    q: (searchParams.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH),
    category: pickCauses(searchParams.getAll('category')),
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
  for (const id of filters.category ?? []) params.append('category', id)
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
  return Boolean(filters.q || filters.category?.length || filters.type || filters.mode)
}

/** Adds the cause to the list, or takes it out if it is there, keeping the listed order. */
export function toggleCause(list, id) {
  return list.includes(id) ? list.filter((other) => other !== id) : pickCauses([...list, id])
}

/** The listing's query string ('' or '?…') for some causes and a type, as in "See all". */
export function jobsQuery({ causes = [], type = '' } = {}) {
  const params = toSearchParams({ category: pickCauses(causes), type: pick(type, ALLOWED.type) })
  const query = params.toString()
  return query ? `?${query}` : ''
}
