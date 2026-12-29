import { z } from 'zod'
import { DURATION_BANDS, STIPEND_KINDS } from '../constants/internships.js'
import { ROLE_LIMITS } from '../constants/jobOptions.js'
import { listOpportunitiesQuery, optional } from './opportunities.schemas.js'

const DURATIONS = Object.keys(DURATION_BANDS)
const stipendMessage = 'stipend takes paid, unpaid or the least monthly stipend in whole rupees, as in ?stipend=10000.'

// paid, unpaid, or a whole number of rupees: the least monthly stipend (?stipend=10000).
const stipend = optional(
  z.union(
    [
      z.enum(STIPEND_KINDS),
      z
        .string()
        .regex(/^\d{1,8}$/)
        .transform(Number)
        .pipe(z.number().int().min(1).max(ROLE_LIMITS.payMax)),
    ],
    { error: stipendMessage },
  ),
)

/**
 * GET /api/v1/internships: the listing's filters, without type (every result is an internship),
 * and stipend, credit and duration. Unknown parameters are refused.
 */
export const listInternshipsQuery = listOpportunitiesQuery.omit({ type: true }).extend({
  stipend,
  credit: optional(z.enum(['yes'], { error: 'credit takes yes, for internships that offer academic credit: ?credit=yes.' })),
  duration: optional(
    z.enum(DURATIONS, { error: `Unknown duration. Use one of: ${DURATIONS.join(', ')} (months).` }),
  ),
})
