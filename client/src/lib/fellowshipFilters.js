// The fellowships listing keeps its filters in the URL as the jobs listing does (lib/jobFilters.js),
// without the type and with four of its own: ?stipend= (a least monthly stipend in rupees),
// ?duration= (a length band in months), ?starts= (a cohort starting within so many months) and
// ?openTo= (who can apply). The same names go to the API.
import {
  fellowshipDurationFilters,
  fellowshipStartFilters,
  fellowshipStipendFilters,
  openToFilters,
} from '../data/fellowships.js'
import { JOBS_PER_PAGE } from '../data/jobOptions.js'
import { activeFilterCount, readFilters, toSearchParams } from './jobFilters.js'

export const FELLOWSHIP_TYPE = 'fellowship'

const ids = (options) => options.map((option) => option.id).filter(Boolean)
const ALLOWED = {
  stipend: ids(fellowshipStipendFilters),
  duration: ids(fellowshipDurationFilters),
  starts: ids(fellowshipStartFilters),
  openTo: ids(openToFilters),
}
const OWN = Object.keys(ALLOWED)

const pick = (value, allowed) => (allowed.includes(value) ? value : '')

/** Reads the filters from URL search params, dropping anything unknown. */
export function readFellowshipFilters(searchParams) {
  const filters = readFilters(searchParams)
  delete filters.type
  for (const key of OWN) filters[key] = pick(searchParams.get(key), ALLOWED[key])
  return filters
}

/** The URL search params for a set of filters, leaving out defaults; the sort and page come last. */
export function toFellowshipSearchParams(filters) {
  const params = toSearchParams({ ...filters, type: '', sort: '', page: 1 })
  for (const key of OWN) if (filters[key]) params.set(key, filters[key])
  for (const [key, value] of toSearchParams({ sort: filters.sort, page: filters.page })) params.set(key, value)
  return params
}

/** The API path for a set of filters. */
export function fellowshipsApiPath(filters) {
  const params = toFellowshipSearchParams(filters)
  params.set('limit', String(JOBS_PER_PAGE))
  return `/fellowships?${params}`
}

/** How many of the sidebar's filters are set: those every role has, and the four of its own. */
export function fellowshipFilterCount(filters) {
  return activeFilterCount({ ...filters, type: '' }) + OWN.filter((key) => filters[key]).length
}

/** Every sidebar filter cleared: what "Clear filters" sets. */
export const NO_FELLOWSHIP_FILTERS = {
  category: [],
  sdg: '',
  state: '',
  city: '',
  commitment: '',
  mode: '',
  stipend: '',
  duration: '',
  starts: '',
  openTo: '',
}

/** The fellowships listing at /fellowships, as RoleListing takes it. */
export const fellowshipListing = {
  read: readFellowshipFilters,
  toParams: toFellowshipSearchParams,
  apiPath: fellowshipsApiPath,
  count: fellowshipFilterCount,
  none: NO_FELLOWSHIP_FILTERS,
}
