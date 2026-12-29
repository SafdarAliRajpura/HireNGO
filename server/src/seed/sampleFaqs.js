import Faq from '../models/Faq.js'
import { faqSlugBase } from '../services/faqs.js'
import { faqs } from './faqs.js'

/**
 * Adds the starter questions when the FAQ is empty. Once there are questions, staff own them,
 * so seeding again leaves them as they are. Returns { added, kept }: how many questions it added
 * and how many were already there.
 */
export async function loadSampleFaqs() {
  const kept = await Faq.countDocuments()
  if (kept > 0) return { added: 0, kept }

  const next = {}
  const docs = faqs.map(({ audience, question, answer }) => {
    next[audience] = (next[audience] ?? -1) + 1
    return { audience, question, answer, slug: faqSlugBase(question), position: next[audience] }
  })
  await Faq.insertMany(docs)
  return { added: docs.length, kept: 0 }
}
