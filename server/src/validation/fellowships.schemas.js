import { z } from 'zod'
import { FELLOWSHIP_AUDIENCES, FELLOWSHIP_DURATION_BANDS, FELLOWSHIP_STARTS } from '../constants/fellowships.js'
import { ROLE_LIMITS } from '../constants/jobOptions.js'
import { listOpportunitiesQuery, optional } from './opportunities.schemas.js'

const DURATIONS = Object.keys(FELLOWSHIP_DURATION_BANDS)
const stipendMessage = 'stipend takes the least monthly stipend in whole rupees, as in ?stipend=20000.'

/**
 * GET /api/v1/fellowships: the listing's filters, without type (every result is a fellowship),
 * and stipend, duration, starts and openTo. Unknown parameters are refused.
 */
export const listFellowshipsQuery = listOpportunitiesQuery.omit({ type: true }).extend({
  stipend: optional(
    z
      .string({ error: stipendMessage })
      .regex(/^\d{1,8}$/, stipendMessage)
      .transform(Number)
      .pipe(z.number().int().min(1, stipendMessage).max(ROLE_LIMITS.payMax, stipendMessage)),
  ),
  duration: optional(
    z.enum(DURATIONS, { error: `Unknown duration. Use one of: ${DURATIONS.join(', ')} (months).` }),
  ),
  starts: optional(
    z.enum(FELLOWSHIP_STARTS, {
      error: `starts takes ${FELLOWSHIP_STARTS.join(' or ')}: cohorts starting within that many months.`,
    }),
  ),
  openTo: optional(z.enum(FELLOWSHIP_AUDIENCES, { error: `Unknown openTo. Use one of: ${FELLOWSHIP_AUDIENCES.join(', ')}.` })),
})
