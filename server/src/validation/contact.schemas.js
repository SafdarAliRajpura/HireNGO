import { z } from 'zod'
import { CONTACT_LIMITS, CONTACT_STATUSES, CONTACT_TOPICS } from '../constants/contact.js'
import { EMAIL_MAX_LENGTH } from '../constants/organizations.js'

const { nameMin, nameMax, messageMin, messageMax } = CONTACT_LIMITS
const MAX_PAGE = 10_000

// An empty query value (?status=) means the same as leaving it out.
const blankToUndefined = (value) => (value === '' ? undefined : value)

const tidy = (value) => value.trim().replace(/\s+/g, ' ')

// Keeps the message's line breaks, with at most one blank line in a row.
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

const emailMessage = 'Enter an email address such as name@example.org, so we can reply.'

const name = text('Write your name.', 'Your name')
  .transform(tidy)
  .pipe(
    z
      .string()
      .min(1, 'Write your name.')
      .min(nameMin, `Write your name in at least ${nameMin} characters.`)
      .max(nameMax, `Keep your name to ${nameMax} characters or fewer.`),
  )

const email = z
  .string({ error: emailMessage })
  .transform((value) => value.trim().toLowerCase())
  .pipe(z.email(emailMessage).max(EMAIL_MAX_LENGTH, 'This email address is too long.'))

const topic = z.enum(CONTACT_TOPICS, { error: 'Choose what your message is about.' })

const message = text('Write your message.', 'The message')
  .transform(tidyLines)
  .pipe(
    z
      .string()
      .min(1, 'Write your message.')
      .min(messageMin, `Tell us a little more: at least ${messageMin} characters.`)
      .max(messageMax, `Keep the message to ${messageMax.toLocaleString('en-IN')} characters or fewer.`),
  )

/**
 * POST /api/v1/contact { name, email, topic, message }. website is a field people never see
 * (a honeypot): a form that fills it in was filled in by a bot.
 */
export const contactBody = z.strictObject({
  name,
  email,
  topic,
  message,
  website: z.string({ error: 'website must be text.' }).max(500).optional(),
})

const pageMessage = `page must be a whole number from 1 to ${MAX_PAGE}.`

/** GET /api/v1/admin/contact?status=new&page=1 */
export const contactQueueQuery = z.strictObject({
  status: z.preprocess(
    blankToUndefined,
    z.enum(CONTACT_STATUSES, { error: `Unknown status. Use one of: ${CONTACT_STATUSES.join(', ')}.` }).optional(),
  ),
  page: z.preprocess(
    blankToUndefined,
    z
      .string({ error: pageMessage })
      .regex(/^\d{1,6}$/, pageMessage)
      .transform(Number)
      .pipe(z.number().int().min(1, pageMessage).max(MAX_PAGE, pageMessage))
      .optional(),
  ),
})

/** PATCH /api/v1/admin/contact/:id { status }: 'handled' once replied to, or back to 'new'. */
export const contactStatusBody = z.strictObject({
  status: z.enum(CONTACT_STATUSES, { error: 'Mark the message handled or new.' }),
})
