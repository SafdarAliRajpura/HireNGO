import { z } from 'zod'
import { MAX_PAGE } from '../constants/paging.js'
import { BADGES } from '../constants/organizations.js'
import { ROLE_DECISION_NOTE_MAX_LENGTH, ROLE_DECISION_REASON_IDS, ROLE_REVIEW_QUEUES } from '../constants/roleReview.js'
import { DECISION_NOTE_MAX_LENGTH, DECISION_REASON_IDS, REVIEW_QUEUES } from '../constants/verification.js'

// An empty query value (?status=) means the same as leaving it out.
const blankToUndefined = (value) => (value === '' ? undefined : value)

// Keeps the note's line breaks, with at most one blank line in a row.
const tidyLines = (value) =>
  value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const pageMessage = `page must be a whole number from 1 to ${MAX_PAGE}.`

const pageParam = z.preprocess(
  blankToUndefined,
  z
    .string({ error: pageMessage })
    .regex(/^\d{1,6}$/, pageMessage)
    .transform(Number)
    .pipe(z.number().int().min(1, pageMessage).max(MAX_PAGE, pageMessage))
    .optional(),
)

/** GET /api/v1/admin/verifications?status=pending&page=1 */
export const reviewQueueQuery = z.strictObject({
  status: z.preprocess(
    blankToUndefined,
    z.enum(REVIEW_QUEUES, { error: `Unknown status. Use one of: ${REVIEW_QUEUES.join(', ')}.` }).optional(),
  ),
  page: pageParam,
})

/** GET /api/v1/admin/opportunities?queue=waiting&page=1 */
export const roleReviewQueueQuery = z.strictObject({
  queue: z.preprocess(
    blankToUndefined,
    z.enum(ROLE_REVIEW_QUEUES, { error: `Unknown queue. Use one of: ${ROLE_REVIEW_QUEUES.join(', ')}.` }).optional(),
  ),
  page: pageParam,
})

/** POST /api/v1/admin/verifications/:orgId/approve: the badges to show, in the usual order. */
export const approveBody = z.strictObject({
  badges: z
    .array(z.enum(BADGES, { error: `Unknown badge. Use one of: ${BADGES.join(', ')}.` }), {
      error: 'badges must be a list.',
    })
    .default([])
    .transform((list) => BADGES.filter((badge) => list.includes(badge))),
})

const noteMessage = 'Add a note that tells the NGO what to fix.'

/** POST /api/v1/admin/verifications/:orgId/reject and /revoke: a reason and a note for the NGO. */
export const decisionBody = z.strictObject({
  reason: z.enum(DECISION_REASON_IDS, { error: 'Pick a reason.' }),
  note: z
    .string({ error: noteMessage })
    .transform(tidyLines)
    .pipe(
      z
        .string()
        .min(1, noteMessage)
        .max(DECISION_NOTE_MAX_LENGTH, `Keep the note to ${DECISION_NOTE_MAX_LENGTH} characters.`),
    ),
})

const roleNoteMessage = 'Add a note that tells the NGO what to change.'

/** POST /api/v1/admin/opportunities/:id/reject and /remove: a reason and a note for the NGO. */
export const roleDecisionBody = z.strictObject({
  reason: z.enum(ROLE_DECISION_REASON_IDS, { error: 'Pick a reason.' }),
  note: z
    .string({ error: roleNoteMessage })
    .transform(tidyLines)
    .pipe(
      z
        .string()
        .min(1, roleNoteMessage)
        .max(ROLE_DECISION_NOTE_MAX_LENGTH, `Keep the note to ${ROLE_DECISION_NOTE_MAX_LENGTH} characters.`),
    ),
})
