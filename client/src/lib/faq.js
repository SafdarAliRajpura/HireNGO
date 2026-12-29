import { faqAudiences } from '../data/faq.js'

// The public FAQ page (/faq, from GET /api/v1/faqs): which group shows, searching the questions
// and splitting answers into paragraphs.

export const FAQ_PATH = '/faq'
export const FAQ_API = '/faqs'
export const FAQ_AUDIENCE_IDS = faqAudiences.map((audience) => audience.id)
export const DEFAULT_FAQ_AUDIENCE = FAQ_AUDIENCE_IDS[0]
const QUERY_MAX_LENGTH = 100
// Shorter search words still find questions, but marking every "a" would only be noise.
const MARKED_WORD_MIN_LENGTH = 2

/**
 * The page's choices from its address (?for=talent&q=fee): audience is null when ?for= is
 * missing or unknown, and q is the search, trimmed.
 */
export function readFaqParams(searchParams) {
  const audience = searchParams.get('for')
  return {
    audience: FAQ_AUDIENCE_IDS.includes(audience) ? audience : null,
    q: (searchParams.get('q') ?? '').trim().slice(0, QUERY_MAX_LENGTH),
  }
}

/** URLSearchParams for { audience, q }, leaving out what is empty. */
export function toFaqSearchParams({ audience, q }) {
  const params = new URLSearchParams()
  if (audience) params.set('for', audience)
  if (q) params.set('q', q)
  return params
}

/** "#how-do-i-apply" gives "how-do-i-apply"; no hash gives ''. */
export function slugFromHash(hash) {
  const slug = hash.replace(/^#/, '')
  try {
    return decodeURIComponent(slug)
  } catch {
    return slug
  }
}

/**
 * The group on show: the one in the address; otherwise the group of the question the link
 * points to (/faq#slug); otherwise the first group.
 */
export function shownAudience(audience, items, slug) {
  if (audience) return audience
  return items?.find((item) => item.slug === slug)?.audience ?? DEFAULT_FAQ_AUDIENCE
}

// Folds case and accents, so "Café" finds "cafe".
const fold = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** The words of a search, folded: "  Darpan   ID " gives ['darpan', 'id']. */
export function searchWords(query) {
  return fold(query).split(/\s+/).filter(Boolean)
}

/** The words worth marking in the results. */
export const markedWords = (query) => searchWords(query).filter((word) => word.length >= MARKED_WORD_MIN_LENGTH)

/** The questions whose question or answer holds every word of the search, in their order. */
export function searchFaqs(items, query) {
  const words = searchWords(query)
  if (words.length === 0) return items
  return items.filter((item) => {
    const text = fold(`${item.question} ${item.answer}`)
    return words.every((word) => text.includes(word))
  })
}

/** How many questions each group has: { everyone: 5, talent: 5, ngo: 5 }. */
export function faqCounts(items) {
  const counts = Object.fromEntries(FAQ_AUDIENCE_IDS.map((audience) => [audience, 0]))
  for (const item of items) if (item.audience in counts) counts[item.audience] += 1
  return counts
}

/** An answer's paragraphs: a blank line starts a new one. */
export function answerParagraphs(answer) {
  return answer
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}

/** The full address of one question, for sharing: https://hirengo.onrender.com/faq#slug. */
export const faqLink = (slug, origin) => `${origin}${FAQ_PATH}#${encodeURIComponent(slug)}`

/**
 * Where an arrow key moves focus in a list of count questions, from the one at index: Down and Up
 * step (wrapping round at the ends), Home and End jump to the first and last. Null for any other
 * key, or when focus is not on a question.
 */
export function questionKeyTarget(key, index, count) {
  if (count < 1 || index < 0 || index >= count) return null
  if (key === 'ArrowDown') return (index + 1) % count
  if (key === 'ArrowUp') return (index - 1 + count) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}
