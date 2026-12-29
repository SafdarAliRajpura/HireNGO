import mongoose from 'mongoose'
import { CONTACT_ACTIONS, CONTACT_PAGE_SIZE, CONTACT_STATUSES } from '../constants/contact.js'
import ContactMessage from '../models/ContactMessage.js'
import { recordAudit, usersById } from '../services/audit.js'
import httpError from '../utils/httpError.js'

// The staff inbox for Contact Us messages (Week 2): read them, reply by email, and mark them
// handled (or back to new). Each change is saved in one transaction with its audit entry.

// New messages oldest first, so none waits behind later ones; handled ones latest first.
const SORTS = {
  new: { createdAt: 1, _id: 1 },
  handled: { handledAt: -1, _id: -1 },
}

const noSuchMessage = () => httpError(404, 'There is no such message.')

/** One message as staff see it. people: usersById() for whoever handled it. */
function staffView(message, people) {
  const handler = message.handledBy ? people.get(String(message.handledBy)) : null
  return {
    id: String(message._id),
    reference: message.reference,
    name: message.name,
    email: message.email,
    topic: message.topic,
    message: message.message,
    status: message.status,
    createdAt: message.createdAt,
    handledAt: message.handledAt,
    handledBy: handler ? { name: handler.name || handler.email } : null,
  }
}

/** How many messages each queue holds. */
async function queueCounts() {
  const grouped = await ContactMessage.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
  return Object.fromEntries(CONTACT_STATUSES.map((status) => [status, grouped.find((group) => group._id === status)?.count ?? 0]))
}

/**
 * GET /api/v1/admin/contact?status=new&page=1 (staff): { items, total, page, pages, limit, counts },
 * 20 a page; counts has the size of each queue.
 */
export async function listContactMessages(req, res) {
  const status = req.valid.query.status ?? 'new'
  const page = req.valid.query.page ?? 1
  const [messages, total, counts] = await Promise.all([
    ContactMessage.find({ status })
      .sort(SORTS[status])
      .skip((page - 1) * CONTACT_PAGE_SIZE)
      .limit(CONTACT_PAGE_SIZE)
      .lean(),
    ContactMessage.countDocuments({ status }),
    queueCounts(),
  ])
  const people = await usersById(messages.map((message) => message.handledBy))

  res.set('Cache-Control', 'no-store')
  res.json({
    items: messages.map((message) => staffView(message, people)),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / CONTACT_PAGE_SIZE)),
    limit: CONTACT_PAGE_SIZE,
    counts,
  })
}

/**
 * PATCH /api/v1/admin/contact/:id { status } (staff): marks a message handled, or moves it back to
 * new. Returns { message, counts }. A message already in that state is left as it is.
 */
export async function setContactStatus(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw noSuchMessage()
  const { status } = req.valid.body

  let saved
  await mongoose.connection.transaction(async (session) => {
    const message = await ContactMessage.findById(req.params.id).session(session)
    if (!message) throw noSuchMessage()
    saved = message
    if (message.status === status) return

    const handled = status === 'handled'
    message.status = status
    message.handledAt = handled ? new Date() : null
    message.handledBy = handled ? req.user.id : null
    await message.save({ session })
    await recordAudit(
      req,
      {
        action: handled ? CONTACT_ACTIONS.handle : CONTACT_ACTIONS.reopen,
        target: { kind: 'contactMessage', id: message._id },
        data: { reference: message.reference, topic: message.topic },
      },
      { session },
    )
  })

  const people = await usersById([saved.handledBy])
  res.set('Cache-Control', 'no-store')
  res.json({ message: staffView(saved.toObject(), people), counts: await queueCounts() })
}
