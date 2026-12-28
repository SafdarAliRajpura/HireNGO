import { z } from 'zod'
import { MAX_LIMIT, MAX_PAGE } from '../constants/paging.js'
import { INDIAN_STATES } from '../constants/places.js'
import { categories, optional, sdg, wholeNumber } from './opportunities.schemas.js'

/** GET /api/v1/ngos. Unknown parameters are refused. */
export const listNgosQuery = z.strictObject({
  q: optional(z.string({ error: 'q must be a single search term.' })),
  category: categories,
  sdg,
  state: optional(z.enum(INDIAN_STATES, { error: 'Unknown state. Use a state or union territory of India.' })),
  page: wholeNumber('page', MAX_PAGE),
  limit: wholeNumber('limit', MAX_LIMIT),
})
