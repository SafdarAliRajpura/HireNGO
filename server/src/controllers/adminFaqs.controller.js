import mongoose from 'mongoose'
import { FAQ_ACTIONS, FAQ_LIMITS } from '../constants/faqs.js'
import Faq from '../models/Faq.js'
import { recordAudit } from '../services/audit.js'
import { freeFaqSlug, inPageOrder } from '../services/faqs.js'
import httpError from '../utils/httpError.js'

// Staff writing the FAQ page's questions (Week 2): add, edit, reorder, hide and show them. Each
// change is saved in one transaction with its audit entry. Questions are hidden, never deleted.

const CONTENT_FIELDS = ['audience', 'question', 'answer']

const noSuchFaq = () => httpError(404, 'There is no such question.')

function faqIdFrom(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw noSuchFaq()
  return req.params.id
}

function noStore(res) {
  res.set('Cache-Control', 'no-store')
  return res
}

/** One question as staff see it, hidden or not. */
function staffView(faq) {
  return {
    id: String(faq._id),
    slug: faq.slug,
    audience: faq.audience,
    question: faq.question,
    answer: faq.answer,
    visible: faq.visible,
    updatedAt: faq.updatedAt,
  }
}

/** Every question, in the page's order. */
async function staffList() {
  const faqs = await Faq.find({}, 'slug audience question answer position visible updatedAt').lean()
  return inPageOrder(faqs).map(staffView)
}

/** The position after the last question for an audience. A full group refuses another. */
async function endOf(audience, session) {
  const count = await Faq.countDocuments({ audience }).session(session)
  if (count >= FAQ_LIMITS.perAudience) {
    throw httpError(409, `A group holds at most ${FAQ_LIMITS.perAudience} questions, counting hidden ones.`, {
      code: 'FAQ_GROUP_FULL',
    })
  }
  const last = await Faq.findOne({ audience }, 'position').sort({ position: -1 }).session(session).lean()
  return last ? last.position + 1 : 0
}

/** GET /api/v1/admin/faqs (staff): { items }, every question in the page's order, hidden ones too. */
export async function listAdminFaqs(req, res) {
  noStore(res).json({ items: await staffList() })
}

/**
 * POST /api/v1/admin/faqs (staff) { audience, question, answer }
 * Adds a question at the end of its group, on show. Returns 201 { faq, items }.
 */
export async function createFaq(req, res) {
  const { audience, question, answer } = req.valid.body
  let created = null
  await mongoose.connection.transaction(async (session) => {
    const position = await endOf(audience, session)
    const slug = await freeFaqSlug(question, { session })
    ;[created] = await Faq.create(
      [{ audience, question, answer, slug, position, createdBy: req.user.id, updatedBy: req.user.id }],
      { session },
    )
    await recordAudit(
      req,
      { action: FAQ_ACTIONS.create, target: { kind: 'faq', id: created._id }, data: { audience, question } },
      { session },
    )
  })
  noStore(res).status(201).json({ faq: staffView(created), items: await staffList() })
}

/**
 * PATCH /api/v1/admin/faqs/:id (staff): any of audience, question, answer and visible.
 * A question moved to another group goes to its end. Its address (slug) never changes, so links
 * to it keep working. Nothing is saved or audited when nothing changes. Returns { faq, items }.
 */
export async function updateFaq(req, res) {
  const id = faqIdFrom(req)
  const changes = req.valid.body
  let updated = null
  await mongoose.connection.transaction(async (session) => {
    const faq = await Faq.findById(id).session(session)
    if (!faq) throw noSuchFaq()
    updated = faq
    const changed = Object.keys(changes).filter((field) => faq[field] !== changes[field])
    if (changed.length === 0) return

    const before = Object.fromEntries(changed.map((field) => [field, faq[field]]))
    if (changed.includes('audience')) faq.position = await endOf(changes.audience, session)
    for (const field of changed) faq[field] = changes[field]
    faq.updatedBy = req.user.id
    await faq.save({ session })

    const after = Object.fromEntries(changed.map((field) => [field, faq[field]]))
    let action = faq.visible ? FAQ_ACTIONS.show : FAQ_ACTIONS.hide
    if (changed.some((field) => CONTENT_FIELDS.includes(field))) action = FAQ_ACTIONS.edit
    await recordAudit(
      req,
      { action, target: { kind: 'faq', id: faq._id }, data: { question: faq.question, before, after } },
      { session },
    )
  })
  noStore(res).json({ faq: staffView(updated), items: await staffList() })
}

/**
 * POST /api/v1/admin/faqs/:id/move (staff) { direction: 'up' | 'down' }
 * Swaps a question with its neighbour in its group, hidden ones included, and numbers the group
 * afresh. The first question going up, or the last going down, stays put. Returns { items }.
 */
export async function moveFaq(req, res) {
  const id = faqIdFrom(req)
  const { direction } = req.valid.body
  await mongoose.connection.transaction(async (session) => {
    const faq = await Faq.findById(id, 'audience question').session(session).lean()
    if (!faq) throw noSuchFaq()
    const group = await Faq.find({ audience: faq.audience }, 'position').sort({ position: 1, _id: 1 }).session(session).lean()
    const from = group.findIndex((item) => item._id.equals(faq._id))
    const to = direction === 'up' ? from - 1 : from + 1
    if (to < 0 || to >= group.length) return

    ;[group[from], group[to]] = [group[to], group[from]]
    const writes = group.flatMap((item, position) =>
      item.position === position ? [] : [{ updateOne: { filter: { _id: item._id }, update: { $set: { position } } } }],
    )
    if (writes.length > 0) await Faq.bulkWrite(writes, { session, timestamps: false })
    await recordAudit(
      req,
      {
        action: FAQ_ACTIONS.move,
        target: { kind: 'faq', id: faq._id },
        data: { question: faq.question, audience: faq.audience, direction, from: from + 1, to: to + 1 },
      },
      { session },
    )
  })
  noStore(res).json({ items: await staffList() })
}
