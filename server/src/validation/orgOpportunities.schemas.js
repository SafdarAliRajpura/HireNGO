import { z } from 'zod'
import { NGO_CLOSE_REASONS, OPPORTUNITY_STATUSES } from '../constants/jobOptions.js'
import { MAX_PAGE } from '../constants/paging.js'
import { optional, wholeNumber } from './opportunities.schemas.js'

const statusMessage = `Unknown status. Use one of: ${OPPORTUNITY_STATUSES.join(', ')}.`

/** GET /api/v1/orgs/:orgId/opportunities: one status or every role, and the page. */
export const orgOpportunitiesQuery = z.strictObject({
  status: optional(z.enum(OPPORTUNITY_STATUSES, { error: statusMessage })),
  page: wholeNumber('page', MAX_PAGE),
})

/** POST /api/v1/orgs/:orgId/opportunities/:id/close: why the role is closing. */
export const closeOpportunityBody = z.strictObject({
  reason: z.enum(NGO_CLOSE_REASONS, {
    error: 'Choose why the role is closing: filled (you found someone) or ngo (another reason).',
  }),
})
