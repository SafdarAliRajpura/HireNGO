import { z } from 'zod'
import { FAQ_AUDIENCES, FAQ_DIRECTIONS, FAQ_LIMITS } from '../constants/faqs.js'

const { questionMin, questionMax, answerMin, answerMax } = FAQ_LIMITS

// An empty query value (?audience=) means the same as leaving it out.
const blankToUndefined = (value) => (value === '' ? undefined : value)

const tidy = (value) => value.trim().replace(/\s+/g, ' ')

// Keeps the answer's line breaks, with at most one blank line in a row.
const tidyLines = (value) =>
  value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const text = (missing, label) =>
  z.string({ error: (issue) => (issue.input === undefined ? missing : `${label} must be text.`) })

const audience = z.enum(FAQ_AUDIENCES, {
  error: `Choose who the question is for: ${FAQ_AUDIENCES.join(', ')}.`,
})

const question = text('Write the question.', 'The question')
  .transform(tidy)
  .pipe(
    z
      .string()
      .min(1, 'Write the question.')
      .min(questionMin, `Write the question in at least ${questionMin} characters.`)
      .max(questionMax, `Keep the question to ${questionMax} characters or fewer.`),
  )

const answer = text('Write the answer.', 'The answer')
  .transform(tidyLines)
  .pipe(
    z
      .string()
      .min(1, 'Write the answer.')
      .min(answerMin, `Write the answer in at least ${answerMin} characters.`)
      .max(answerMax, `Keep the answer to ${answerMax.toLocaleString('en-IN')} characters or fewer.`),
  )

/** GET /api/v1/faqs?audience=talent */
export const listFaqsQuery = z.strictObject({
  audience: z.preprocess(blankToUndefined, audience.optional()),
})

/** POST /api/v1/admin/faqs { audience, question, answer } */
export const newFaqBody = z.strictObject({ audience, question, answer })

/** PATCH /api/v1/admin/faqs/:id: any of audience, question, answer and visible. */
export const faqChangesBody = z
  .strictObject({
    audience: audience.optional(),
    question: question.optional(),
    answer: answer.optional(),
    visible: z.boolean({ error: 'visible must be true or false.' }).optional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    error: 'Send at least one change: audience, question, answer or visible.',
  })

/** POST /api/v1/admin/faqs/:id/move { direction } */
export const moveFaqBody = z.strictObject({
  direction: z.enum(FAQ_DIRECTIONS, { error: 'Move the question up or down.' }),
})
