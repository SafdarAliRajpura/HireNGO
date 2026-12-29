// The listing keeps its filters in the URL (?q=&category=&sdg=&state=&city=&type=&commitment=
// &mode=&sort=&page=), so a search can be shared, bookmarked and restored with the back button. Several
// causes repeat the category param (?category=education&category=healthcare).
import { categories } from '../data/categories.js'
import { JOBS_PER_PAGE, commitments, jobSorts, jobTypes, workModes } from '../data/jobOptions.js'
import { indianStates } from '../data/places.js'
import { pickSdg } from './sdgs.js'

const ALLOWED = {
  category: categories.map((category) => category.id),
  state: indianStates,
  type: jobTypes.map((type) => type.id),
  commitment: Object.keys(commitments),
  mode: workModes.map((mode) => mode.id),
  sort: jobSorts.map((sort) => sort.id),
}
const DEFAULT_SORT = jobSorts[0].id
const MAX_QUERY_LENGTH = 100
// The API takes city names up to 60 characters.
const MAX_CITY_LENGTH = 60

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
    sdg: pickSdg(searchParams.get('sdg')),
    state: pick(searchParams.get('state'), ALLOWED.state),
    city: (searchParams.get('city') ?? '').trim().slice(0, MAX_CITY_LENGTH),
    type: pick(searchParams.get('type'), ALLOWED.type),
    commitment: pick(searchParams.get('commitment'), ALLOWED.commitment),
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
  if (filters.sdg) params.set('sdg', String(filters.sdg))
  if (filters.state) params.set('state', filters.state)
  if (filters.city) params.set('city', filters.city)
  if (filters.type) params.set('type', filters.type)
  if (filters.commitment) params.set('commitment', filters.commitment)
  if (filters.mode) params.set('mode', filters.mode)
  if (filters.sort && filters.sort !== DEFAULT_SORT) params.set('sort', filters.sort)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

/** The API path for a set of filters. */
export function toApiPath(filters) {
  const params = toSearchParams(filters)
  params.set('limit', String(JOBS_PER_PAGE))
  return `/opportunities?${params}`
}

/** True when any filter other than the sort order is set. */
export function hasActiveFilters(filters) {
  return Boolean(filters.q || activeFilterCount(filters))
}

/**
 * How many of the sidebar's filters are set: each cause, the UN goal, the state, the city, the
 * type, the commitment and the work mode.
 */
export function activeFilterCount(filters) {
  const single = [filters.sdg, filters.state, filters.city, filters.type, filters.commitment, filters.mode]
  return (filters.category?.length ?? 0) + single.filter(Boolean).length
}

/** The API path for the city filter's list: every city with open roles, or one state's; of one type with type. */
export function citiesApiPath(state, type = '') {
  const params = new URLSearchParams()
  if (state) params.set('state', state)
  if (type) params.set('type', type)
  const query = params.toString()
  return query ? `/opportunities/cities?${query}` : '/opportunities/cities'
}

/** The API path for the state filter's list: every state with open roles, or with roles of one type. */
export function statesApiPath(type = '') {
  return type ? `/opportunities/states?${new URLSearchParams({ type })}` : '/opportunities/states'
}

/** Every sidebar filter cleared: what "Clear filters" sets. */
export const NO_FILTERS = { category: [], sdg: '', state: '', city: '', type: '', commitment: '', mode: '' }

/** The jobs listing at /jobs, as RoleListing takes it. */
export const jobListing = {
  read: readFilters,
  toParams: toSearchParams,
  apiPath: toApiPath,
  count: activeFilterCount,
  none: NO_FILTERS,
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
