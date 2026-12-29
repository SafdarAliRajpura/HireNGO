import { OPPORTUNITY_ACTIONS } from '../constants/jobOptions.js'
import {
  FLAG_MATCH_LENGTH,
  MAX_FLAGS,
  PAY_OUTLIER,
  REPEAT_WINDOW_DAYS,
  REVIEW_RULES,
  TEXT_RULES,
} from '../constants/roleReview.js'
import AuditLog from '../models/AuditLog.js'

// The scam checks (docs/MVP_SPEC.md, 6.6): what in a role needs a moderator's look before it goes
// live. Each flag is { rule, field, match }: the rule, where it matched (such as 'summary',
// 'description.2' or 'questions.0.prompt') and the words it matched, so they can be highlighted.

const DAY_MS = 24 * 60 * 60 * 1000
const LIST_FIELDS = ['description', 'responsibilities', 'requirements', 'skills', 'benefits']
const rupees = new Intl.NumberFormat('en-IN')

/** The role's text, as [field, text] pairs, in the order a moderator reads it. */
function textsOf(role) {
  const texts = [
    ['title', role.title],
    ['summary', role.summary],
  ]
  for (const field of LIST_FIELDS) {
    ;(role[field] ?? []).forEach((text, index) => texts.push([`${field}.${index}`, text]))
  }
  ;(role.questions ?? []).forEach((question, index) => {
    texts.push([`questions.${index}.prompt`, question.prompt])
    ;(question.options ?? []).forEach((option, n) => texts.push([`questions.${index}.options.${n}`, option]))
  })
  return texts.filter(([, text]) => typeof text === 'string' && text.trim() !== '')
}

/** Every match of a pattern in the text. */
function matchesOf(pattern, text) {
  const global = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`)
  return [...text.matchAll(global)].map((found) => found[0].trim()).filter(Boolean)
}

/** Flags for the rules that read the role's text: fee, payment-id and contact. */
export function textFlags(role) {
  const flags = []
  for (const [field, text] of textsOf(role)) {
    for (const [rule, patterns] of Object.entries(TEXT_RULES)) {
      const seen = new Set()
      for (const pattern of patterns) {
        for (const match of matchesOf(pattern, text)) {
          const key = match.toLowerCase()
          if (seen.has(key)) continue
          seen.add(key)
          flags.push({ rule, field, match: match.slice(0, FLAG_MATCH_LENGTH) })
        }
      }
    }
  }
  return flags
}

/**
 * A pay-outlier flag when a paid role pays under ₹5,000 or over ₹3,00,000 a month, or an
 * internship's or fellowship's stipend is over ₹3,00,000 a month. A small stipend is usual for both.
 */
export function payFlags(role) {
  if (role.type === 'internship' || role.type === 'fellowship') {
    const terms = role[role.type]
    const stipend = role.type === 'internship' && !terms?.paid ? null : terms?.stipend
    if (stipend == null || stipend <= PAY_OUTLIER.monthlyMax) return []
    return [{ rule: 'pay-outlier', field: `${role.type}.stipend`, match: `₹${rupees.format(stipend)} a month` }]
  }
  const pay = role.pay
  if (role.type !== 'job' || pay?.min == null) return []
  const perMonth = (amount) => (pay.period === 'year' ? amount / 12 : amount)
  const low = perMonth(pay.min) < PAY_OUTLIER.monthlyMin
  const high = perMonth(pay.max ?? pay.min) > PAY_OUTLIER.monthlyMax
  if (!low && !high) return []
  const amount = high && !low ? (pay.max ?? pay.min) : pay.min
  return [{ rule: 'pay-outlier', field: 'pay', match: `₹${rupees.format(amount)} a ${pay.period === 'year' ? 'year' : 'month'}` }]
}

/** Every flag for the role; repeat adds the flag for an organization with a recent rejection. */
export function scamFlags(role, { repeat = false } = {}) {
  const flags = [...textFlags(role), ...payFlags(role)]
  if (repeat) flags.push({ rule: 'repeat', field: null, match: null })
  return flags.slice(0, MAX_FLAGS)
}

const flagKey = (flag) => `${flag.rule}|${(flag.match ?? '').toLowerCase()}`

/**
 * The flags in `after` that `before` did not have: a live role goes back to review only for what
 * an edit added, not for what a moderator already let through.
 */
export function newFlags(before, after) {
  const known = new Set(before.map(flagKey))
  return after.filter((flag) => !known.has(flagKey(flag)))
}

/** Whether a role of the organization was rejected or removed in review in the last 30 days. */
export async function hadRecentRejection(organizationId, now = Date.now()) {
  const found = await AuditLog.exists({
    action: { $in: [OPPORTUNITY_ACTIONS.reject, OPPORTUNITY_ACTIONS.remove] },
    'data.organization': organizationId,
    at: { $gte: new Date(now - REPEAT_WINDOW_DAYS * DAY_MS) },
  })
  return Boolean(found)
}

/** The flags that hold back a draft being published (role is a plain object). */
export async function publishFlags(role) {
  return scamFlags(role, { repeat: await hadRecentRejection(role.organization) })
}

/** The rules that matched, once each, in the order of REVIEW_RULES. */
export function rulesOf(flags) {
  const found = new Set((flags ?? []).map((flag) => flag.rule))
  return REVIEW_RULES.filter((rule) => found.has(rule))
}
