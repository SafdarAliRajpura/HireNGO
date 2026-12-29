// Formatting helpers for jobs: pay, dates and places, and an internship's or fellowship's terms.
// Wording comes from data/.
import { categories } from '../data/categories.js'
import { fellowshipAudiences, fellowshipTerms } from '../data/fellowships.js'
import { internshipTerms } from '../data/internships.js'
import { commitments, payPeriods, workModes } from '../data/jobOptions.js'
import { pages } from '../data/pages.js'

const card = pages.jobCard
const DAY_MS = 24 * 60 * 60 * 1000
// A role closing within this many days is flagged as closing soon.
export const CLOSING_SOON_DAYS = 7

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const relative = new Intl.RelativeTimeFormat('en-IN', { numeric: 'auto' })

const categoryById = new Map(categories.map((category) => [category.id, category]))
const modeLabels = new Map(workModes.map((mode) => [mode.id, mode.label]))

/** The cause from categories.js for a category id (with a neutral fallback). */
export function causeOf(id) {
  return categoryById.get(id) ?? { id, label: id, dye: '#4a4f75', icon: null }
}

/** { amount: "₹28,000–₹34,000", period: "a month" }, or a single amount for a fixed sum. */
export function payParts(pay) {
  if (!pay) return null
  const amount =
    pay.max != null && pay.max !== pay.min
      ? `${rupees.format(pay.min)}–${rupees.format(pay.max)}`
      : rupees.format(pay.min)
  return { amount, period: payPeriods[pay.period] ?? '' }
}

/** "₹28,000–₹34,000 a month", or "₹12,000 a month" for a fixed amount. */
export function formatPay(pay) {
  const parts = payParts(pay)
  return parts ? `${parts.amount} ${parts.period}`.trim() : null
}

// Where each kind of role has its own pages; every other role is under /jobs.
const ROLE_LISTS = { internship: '/internships', fellowship: '/fellowships' }

/** A role's own page: /internships/:slug, /fellowships/:slug, or /jobs/:slug for any other role. */
export function rolePath(role) {
  return `${ROLE_LISTS[role.type] ?? '/jobs'}/${role.slug}`
}

/** An internship's stipend: { amount: "₹8,000", period: "a month" }, or null when it is unpaid or not set. */
export function stipendParts(terms) {
  if (!terms?.paid || terms.stipend == null) return null
  return { amount: rupees.format(terms.stipend), period: internshipTerms.perMonth }
}

/** "₹8,000 a month", "Unpaid", or null when the NGO has not said yet. */
export function formatStipend(terms) {
  const parts = stipendParts(terms)
  if (parts) return `${parts.amount} ${parts.period}`
  return terms?.paid === false ? internshipTerms.unpaid : null
}

/** "6 weeks" or "3 months", or null without a length. */
export function formatDuration(terms) {
  if (!terms?.duration) return null
  const unit = internshipTerms.units[terms.durationUnit] ?? internshipTerms.units.months
  return `${terms.duration} ${unit(terms.duration)}`
}

/** "4 academic credits", "Academic credit" when the number is not given, or null without credit. */
export function formatCredit(terms) {
  if (!terms?.credit) return null
  return terms.credits ? internshipTerms.credits(terms.credits) : internshipTerms.credit
}

/** Beside the label "Academic credit": "4 credits", "Offered" or "Not offered". */
export function creditAnswer(terms) {
  if (!terms?.credit) return internshipTerms.creditNotOffered
  return terms.credits ? internshipTerms.creditsShort(terms.credits) : internshipTerms.creditOffered
}

const audienceLabels = new Map(fellowshipAudiences.map((audience) => [audience.id, audience.label]))

/** A fellowship's stipend: { amount: "₹22,000", period: "a month" }, or null while it is not set. */
export function fellowshipStipendParts(terms) {
  if (terms?.stipend == null) return null
  return { amount: rupees.format(terms.stipend), period: fellowshipTerms.perMonth }
}

/** "₹22,000 a month", or null while it is not set. */
export function formatFellowshipStipend(terms) {
  const parts = fellowshipStipendParts(terms)
  return parts ? `${parts.amount} ${parts.period}` : null
}

/** "18 months", or null without a length. */
export function formatMonths(terms) {
  return terms?.months ? fellowshipTerms.months(terms.months) : null
}

/** A day written as "2027-03-01", as "1 Mar 2027" in the reader's calendar, so it never shifts. */
export function formatDay(text) {
  const [year, month, day] = text.split('-').map(Number)
  return shortDate.format(new Date(year, month - 1, day))
}

/** "1 Mar 2027", the day the cohort starts, or null while it is not set. */
export function formatCohortStart(terms) {
  return terms?.startDate ? formatDay(terms.startDate) : null
}

/** Who can apply, as labels in the usual order: ["Graduates", "Working professionals"]. */
export function openToLabels(terms) {
  return (terms?.openTo ?? []).map((id) => audienceLabels.get(id) ?? id)
}

/** "Full-time", or "Flexible hours · 4 hrs a week" when weekly hours are set. */
export function formatCommitment(job) {
  const label = commitments[job.commitment] ?? job.commitment
  return job.hoursPerWeek ? `${label} · ${card.hours(job.hoursPerWeek)}` : label
}

/** "Pune · On-site", "Bengaluru · Hybrid" or "Remote". */
export function formatPlace(job) {
  if (job.mode === 'remote' || !job.location?.city) return card.remote
  return `${job.location.city} · ${modeLabels.get(job.mode) ?? job.mode}`
}

/** "12 Jan 2027". */
export function formatDate(value) {
  return shortDate.format(new Date(value))
}

function startOfDay(value) {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return date
}

/** Whole calendar days from today to the date: 0 today, 1 tomorrow, negative once it has passed. */
export function daysUntil(value) {
  return Math.round((startOfDay(value) - startOfDay(Date.now())) / DAY_MS)
}

/** "Posted today", "Posted 3 days ago", "Posted 2 weeks ago". */
export function formatPosted(value) {
  const days = -daysUntil(value)
  const when = days < 7 ? relative.format(-days, 'day') : relative.format(-Math.floor(days / 7), 'week')
  return card.posted(when)
}

/** True while the role takes applications. */
export function isOpen(job) {
  return job.status === 'open' && new Date(job.deadline).getTime() >= Date.now()
}

/** The closing line for a role, and whether to flag it as closing soon. */
export function formatDeadline(job) {
  if (!isOpen(job)) return { text: card.closed, soon: false, closed: true }
  const days = daysUntil(job.deadline)
  if (days <= 0) return { text: card.closesToday, soon: true, closed: false }
  if (days <= CLOSING_SOON_DAYS) return { text: card.closesIn(days), soon: true, closed: false }
  return { text: card.closesOn(formatDate(job.deadline)), soon: false, closed: false }
}
