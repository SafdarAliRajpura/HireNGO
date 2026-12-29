// Internships (docs/MVP_SPEC.md, 7.6): the terms only an internship has, and the listing's
// filters for them. The ids match client/src/data/internships.js.

// How long an internship lasts, in weeks or in months, and the most it may last in each.
export const DURATION_UNITS = ['weeks', 'months']
export const INTERNSHIP_LIMITS = {
  weeks: { min: 1, max: 52 },
  months: { min: 1, max: 12 },
  // Academic credits an intern can earn, when the NGO knows how many.
  creditsMax: 30,
}

const WEEKS_PER_MONTH = 52 / 12

/** The length in months, to two places, so the filters can compare weeks and months: 6 weeks is 1.38. */
export function monthsOf(duration, unit) {
  const months = unit === 'weeks' ? duration / WEEKS_PER_MONTH : duration
  return Math.round(months * 100) / 100
}

// The listing's length filter (?duration=), in months: longer than `over` and up to `upTo`.
export const DURATION_BANDS = {
  'up-to-1': { over: 0, upTo: 1 },
  '1-3': { over: 1, upTo: 3 },
  '3-6': { over: 3, upTo: 6 },
  '6-12': { over: 6, upTo: 12 },
}

// The listing's stipend filter (?stipend=) takes one of these, or the least monthly stipend in rupees.
export const STIPEND_KINDS = ['paid', 'unpaid']
