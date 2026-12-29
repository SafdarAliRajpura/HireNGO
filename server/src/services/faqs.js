import { FAQ_AUDIENCES } from '../constants/faqs.js'
import Faq from '../models/Faq.js'
import slugify from '../utils/slugify.js'

// Long enough to read as the question, short enough for a link.
const SLUG_MAX_LENGTH = 80
const AUDIENCE_ORDER = Object.fromEntries(FAQ_AUDIENCES.map((audience, index) => [audience, index]))

/** "How do I apply for a role?" gives "how-do-i-apply-for-a-role". */
export function faqSlugBase(question) {
  return slugify(question).slice(0, SLUG_MAX_LENGTH).replace(/-+$/, '') || 'question'
}

/** A free address for a new question, such as how-do-i-apply-for-a-role-2 when the first is taken. */
export async function freeFaqSlug(question, { session = null } = {}) {
  const base = faqSlugBase(question)
  for (let n = 1; n < 50; n += 1) {
    const slug = n === 1 ? base : `${base}-${n}`
    if (!(await Faq.exists({ slug }).session(session))) return slug
  }
  return `${base}-${Date.now().toString(36)}`
}

/**
 * Questions in the order the page shows them: by audience (everyone, talent, ngo), then by
 * position, and by when they were added where two share a position.
 */
export function inPageOrder(faqs) {
  return [...faqs].sort(
    (a, b) =>
      AUDIENCE_ORDER[a.audience] - AUDIENCE_ORDER[b.audience] ||
      a.position - b.position ||
      String(a._id).localeCompare(String(b._id)),
  )
}
