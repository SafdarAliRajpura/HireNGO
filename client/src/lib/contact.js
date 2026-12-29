import { CONTACT_LIMITS, contactPage, contactTopics } from '../data/contact.js'
import { requestProblem } from './account.js'
import { sendJson } from './api.js'

// The Contact Us form (POST /api/v1/contact), and the checks it runs before sending. The server
// has the final say; these limits match server/src/constants/contact.js.

export const CONTACT_API = '/contact'
export const CONTACT_FIELDS = ['name', 'email', 'topic', 'message']
export const CONTACT_TOPIC_IDS = contactTopics.map((topic) => topic.id)

const errors = contactPage.form.errors
const { nameMin, nameMax, messageMin, messageMax } = CONTACT_LIMITS
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const tidy = (value) => value.trim().replace(/\s+/g, ' ')

/** A message as the server keeps it: line breaks kept, spaces squeezed, at most one blank line in a row. */
export function tidyMessage(value) {
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** The topic in the address (/contact?topic=ngo), or '' when it names none. */
export function topicFrom(searchParams) {
  const topic = searchParams.get('topic')
  return CONTACT_TOPIC_IDS.includes(topic) ? topic : ''
}

/** A blank draft, with the name and email of a signed-in account filled in. */
export const emptyDraft = ({ user, topic = '' } = {}) => ({
  name: user?.name ?? '',
  email: user?.email ?? '',
  topic,
  message: '',
  website: '',
})

/** What to send for a draft, tidied as the server would. The hidden field goes only when filled. */
export function contactBody({ name, email, topic, message, website }) {
  return {
    name: tidy(name),
    email: email.trim(),
    topic,
    message: tidyMessage(message),
    ...(website ? { website } : {}),
  }
}

/** Checks a draft. Returns a message for each field with a problem, in the form's order. */
export function validateContact(draft) {
  const problems = {}
  const { name, email, topic, message } = contactBody(draft)
  if (!name) problems.name = errors.nameMissing
  else if (name.length < nameMin) problems.name = errors.nameShort
  else if (name.length > nameMax) problems.name = errors.nameLong
  if (!EMAIL.test(email)) problems.email = errors.email
  if (!CONTACT_TOPIC_IDS.includes(topic)) problems.topic = errors.topic
  if (!message) problems.message = errors.messageMissing
  else if ([...message].length < messageMin) problems.message = errors.messageShort
  else if ([...message].length > messageMax) problems.message = errors.messageLong
  return problems
}

/** The first word of a name, to thank someone by: "Asha" for "Asha Rao". */
export const firstName = (name) => tidy(name).split(' ')[0] ?? ''

/** POST /contact: resolves to { received, reference }. */
export const sendContact = (draft) => sendJson(CONTACT_API, contactBody(draft))

/**
 * A failed send (an ApiError) as { fields, message }: fields holds messages for the form's fields,
 * message one for the send as a whole (or null). Too many messages in an hour keeps the server's
 * own words, which say so.
 */
export function contactFailure(error) {
  const fields = Object.fromEntries(Object.entries(error.fields ?? {}).filter(([field]) => CONTACT_FIELDS.includes(field)))
  if (Object.keys(fields).length > 0) return { fields, message: null }
  if ([400, 429].includes(error.status) && error.message) return { fields: {}, message: error.message }
  return { fields: {}, message: requestProblem(error) }
}
