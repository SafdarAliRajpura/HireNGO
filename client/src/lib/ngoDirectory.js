// The NGO directory keeps its filters in the URL (?q=&category=&sdg=&state=&page=), as the jobs
// listing does, so a search can be shared and restored with the back button. Several causes
// repeat the category param.
import { NGOS_PER_PAGE } from '../data/ngos.js'
import { indianStates } from '../data/places.js'
import { pickCauses } from './jobFilters.js'
import { pickSdg } from './sdgs.js'

export const NGOS_PATH = '/ngos'
const MAX_QUERY_LENGTH = 100

/** Reads the filters from URL search params, dropping anything unknown. category is a list. */
export function readNgoFilters(searchParams) {
  const page = Number.parseInt(searchParams.get('page') ?? '', 10)
  const state = searchParams.get('state') ?? ''
  return {
    q: (searchParams.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH),
    category: pickCauses(searchParams.getAll('category')),
    sdg: pickSdg(searchParams.get('sdg')),
    state: indianStates.includes(state) ? state : '',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

/** The URL search params for a set of filters, leaving out empty ones so URLs stay short. */
export function toNgoSearchParams(filters) {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  for (const id of filters.category ?? []) params.append('category', id)
  if (filters.sdg) params.set('sdg', String(filters.sdg))
  if (filters.state) params.set('state', filters.state)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

/** The API path for a page of the directory. */
export function ngosApiPath(filters) {
  const params = toNgoSearchParams(filters)
  params.set('limit', String(NGOS_PER_PAGE))
  return `${NGOS_PATH}?${params}`
}

/** True when any filter is set. */
export function hasNgoFilters(filters) {
  return Boolean(filters.q || filters.category?.length || filters.sdg || filters.state)
}

/** An NGO's public profile page. */
export function ngoPath(slug) {
  return `${NGOS_PATH}/${slug}`
}

/** The API path for an NGO's profile. */
export function ngoApiPath(slug) {
  return `${NGOS_PATH}/${encodeURIComponent(slug)}`
}

/** "Trust · Pune, Maharashtra · Since 2012": what the NGO is, where it is based and since when. */
export function ngoFacts(ngo, { legalTypes, since }) {
  const place = [ngo.city, ngo.state].filter(Boolean).join(', ')
  return [legalTypes[ngo.legalType], place, ngo.foundedYear && since(ngo.foundedYear)].filter(Boolean).join(' · ')
}

/** The query string ('' or '?…') the profile's back link returns to, when the visitor came from the directory. */
export function directoryReturn(from) {
  return typeof from === 'string' && from.startsWith('?') ? from : ''
}
