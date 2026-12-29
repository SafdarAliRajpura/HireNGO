import { adminFaq } from '../data/adminFaq.js'
import { FAQ_LIMITS } from '../data/faq.js'
import { requestProblem } from './account.js'
import { sendJson } from './api.js'
import { FAQ_AUDIENCE_IDS } from './faq.js'

// The staff screen that writes the FAQ (/api/v1/admin/faqs), and the checks it runs before
// sending. The server has the final say; these limits match server/src/constants/faqs.js.

export const ADMIN_FAQ_API = '/admin/faqs'
export const FAQ_FIELDS = ['audience', 'question', 'answer']

const errors = adminFaq.form.errors
const { questionMin, questionMax, answerMin, answerMax } = FAQ_LIMITS

const tidy = (value) => value.trim().replace(/\s+/g, ' ')

/** An answer as the server keeps it: line breaks kept, spaces squeezed, at most one blank line in a row. */
export function tidyAnswer(value) {
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** A blank draft for a group. */
export const emptyDraft = (audience) => ({ audience, question: '', answer: '' })

/** A draft from a question, to edit it. */
export const draftFrom = (faq) => ({ audience: faq.audience, question: faq.question, answer: faq.answer })

/** What to send for a draft, tidied as the server would. */
export const faqBody = ({ audience, question, answer }) => ({ audience, question: tidy(question), answer: tidyAnswer(answer) })

/** The fields a draft changes on a question: {} when it changes nothing. */
export function faqChanges(faq, draft) {
  const body = faqBody(draft)
  return Object.fromEntries(FAQ_FIELDS.filter((field) => body[field] !== faq[field]).map((field) => [field, body[field]]))
}

/** Checks a draft. Returns a message for each field with a problem, in the form's order. */
export function validateFaq(draft) {
  const problems = {}
  const { audience, question, answer } = faqBody(draft)
  if (!FAQ_AUDIENCE_IDS.includes(audience)) problems.audience = errors.audience
  if (!question) problems.question = errors.questionMissing
  else if (question.length < questionMin) problems.question = errors.questionShort
  else if (question.length > questionMax) problems.question = errors.questionLong
  if (!answer) problems.answer = errors.answerMissing
  else if (answer.length < answerMin) problems.answer = errors.answerShort
  else if (answer.length > answerMax) problems.answer = errors.answerLong
  return problems
}

/** How many questions each group holds, hidden ones included. */
export function groupSizes(items) {
  const sizes = Object.fromEntries(FAQ_AUDIENCE_IDS.map((audience) => [audience, 0]))
  for (const item of items) if (item.audience in sizes) sizes[item.audience] += 1
  return sizes
}

/** The search part of the screen's address for a group: '' for the first. */
export const groupSearch = (audience) => (audience === FAQ_AUDIENCE_IDS[0] ? '' : `?for=${audience}`)

// Requests. Each resolves to the server's { faq, items } or { items }, items being every question.

/** POST /admin/faqs: adds a question at the end of its group. */
export const createFaq = (draft) => sendJson(ADMIN_FAQ_API, faqBody(draft))

/** PATCH /admin/faqs/:id with the fields that change (audience, question, answer, visible). */
export const updateFaq = (id, changes) => sendJson(`${ADMIN_FAQ_API}/${id}`, changes, { method: 'PATCH' })

/** POST /admin/faqs/:id/move: 'up' or 'down' within its group. */
export const moveFaq = (id, direction) => sendJson(`${ADMIN_FAQ_API}/${id}/move`, { direction })

/**
 * A failed request (an ApiError) as { fields, message }: fields holds messages for the form's
 * fields, message one for the request as a whole (or null).
 */
export function faqFailure(error) {
  const fields = Object.fromEntries(Object.entries(error.fields ?? {}).filter(([field]) => FAQ_FIELDS.includes(field)))
  if (Object.keys(fields).length > 0) return { fields, message: null }
  if ([400, 404, 409].includes(error.status) && error.message) return { fields: {}, message: error.message }
  return { fields: {}, message: requestProblem(error) }
}
