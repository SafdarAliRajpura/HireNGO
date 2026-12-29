import Faq from '../models/Faq.js'
import { inPageOrder } from '../services/faqs.js'

// The public FAQ (Week 2). No sign-in needed.

/** One question as the FAQ page shows it. */
const publicView = (faq) => ({ slug: faq.slug, audience: faq.audience, question: faq.question, answer: faq.answer })

/**
 * GET /api/v1/faqs?audience=talent (public)
 * The questions on show, by audience (everyone, talent, then ngo) and in the order staff set
 * within each. audience keeps one group. Returns { items: [{ slug, audience, question, answer }] }.
 */
export async function listFaqs(req, res) {
  const { audience } = req.valid.query
  const faqs = await Faq.find(
    { visible: true, ...(audience ? { audience } : {}) },
    'slug audience question answer position',
  ).lean()
  res.json({ items: inPageOrder(faqs).map(publicView) })
}
