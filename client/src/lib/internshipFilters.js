// The internships listing keeps its filters in the URL as the jobs listing does (lib/jobFilters.js),
// without the type and with three of its own: ?stipend= (paid, unpaid or a least monthly stipend
// in rupees), ?credit=yes and ?duration= (a length band in months). The same names go to the API.
import { creditFilters, durationFilters, stipendFilters } from '../data/internships.js'
import { JOBS_PER_PAGE } from '../data/jobOptions.js'
import { activeFilterCount, readFilters, toSearchParams } from './jobFilters.js'

export const INTERNSHIP_TYPE = 'internship'

const ids = (options) => options.map((option) => option.id).filter(Boolean)
const ALLOWED = {
  stipend: ids(stipendFilters),
  credit: ids(creditFilters),
  duration: ids(durationFilters),
}
const OWN = Object.keys(ALLOWED)

const pick = (value, allowed) => (allowed.includes(value) ? value : '')

/** Reads the filters from URL search params, dropping anything unknown. */
export function readInternshipFilters(searchParams) {
  const filters = readFilters(searchParams)
  delete filters.type
  for (const key of OWN) filters[key] = pick(searchParams.get(key), ALLOWED[key])
  return filters
}

/** The URL search params for a set of filters, leaving out defaults; the sort and page come last. */
export function toInternshipSearchParams(filters) {
  const params = toSearchParams({ ...filters, type: '', sort: '', page: 1 })
  for (const key of OWN) if (filters[key]) params.set(key, filters[key])
  for (const [key, value] of toSearchParams({ sort: filters.sort, page: filters.page })) params.set(key, value)
  return params
}

/** The API path for a set of filters. */
export function internshipsApiPath(filters) {
  const params = toInternshipSearchParams(filters)
  params.set('limit', String(JOBS_PER_PAGE))
  return `/internships?${params}`
}

/** How many of the sidebar's filters are set: those every role has, and the stipend, credit and length. */
export function internshipFilterCount(filters) {
  return activeFilterCount({ ...filters, type: '' }) + OWN.filter((key) => filters[key]).length
}

/** Every sidebar filter cleared: what "Clear filters" sets. */
export const NO_INTERNSHIP_FILTERS = {
  category: [],
  sdg: '',
  state: '',
  city: '',
  commitment: '',
  mode: '',
  stipend: '',
  credit: '',
  duration: '',
}

/** The internships listing at /internships, as RoleListing takes it. */
export const internshipListing = {
  read: readInternshipFilters,
  toParams: toInternshipSearchParams,
  apiPath: internshipsApiPath,
  count: internshipFilterCount,
  none: NO_INTERNSHIP_FILTERS,
}
