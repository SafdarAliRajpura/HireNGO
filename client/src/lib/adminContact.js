import { sendJson } from './api.js'

// The staff inbox of Contact us messages (/api/v1/admin/contact). The server has the final say;
// these match server/src/constants/contact.js.

export const ADMIN_CONTACT_API = '/admin/contact'
export const CONTACT_QUEUES = ['new', 'handled']
// Longer messages start folded to a few lines, with a button to read them in full.
export const FOLD_AFTER_CHARACTERS = 320
const FOLD_AFTER_LINES = 4

/** The queue and page in the address: ?status=handled&page=2 (new and page 1 by default). */
export function contactQueueFrom(searchParams) {
  const status = searchParams.get('status')
  const page = Number(searchParams.get('page'))
  return {
    status: CONTACT_QUEUES.includes(status) ? status : 'new',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

/** The API path for a queue's page. */
export function contactQueueApiPath({ status, page }) {
  return `${ADMIN_CONTACT_API}?status=${status}${page > 1 ? `&page=${page}` : ''}`
}

/** The search part of the queue's address: '' for the first page of new messages. */
export function contactQueueSearch({ status, page = 1 }) {
  const params = new URLSearchParams()
  if (status !== 'new') params.set('status', status)
  if (page > 1) params.set('page', String(page))
  const search = params.toString()
  return search ? `?${search}` : ''
}

/** The other queue: where a message goes when its button is pressed. */
export function otherQueue(status) {
  return status === 'handled' ? 'new' : 'handled'
}

/** True when a message is long enough to start folded. */
export function isLongMessage(text = '') {
  return text.length > FOLD_AFTER_CHARACTERS || text.split('\n').length > FOLD_AFTER_LINES
}

/** A mailto: address that replies to the sender, with a subject that carries the reference. */
export function replyHref({ email, reference }, subject) {
  return `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}?subject=${encodeURIComponent(subject(reference))}`
}

/** Marks a message handled or moves it back to new. Resolves to { message, counts }. */
export function setContactStatus(id, status) {
  return sendJson(`${ADMIN_CONTACT_API}/${encodeURIComponent(id)}`, { status }, { method: 'PATCH' })
}
