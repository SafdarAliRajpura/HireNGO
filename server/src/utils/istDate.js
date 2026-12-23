// Calendar dates in India Standard Time (UTC+5:30 all year), for closing dates: a role that
// closes on 25 January takes applications until the end of that day in India.

const DAY_MS = 24 * 60 * 60 * 1000
const IST = 'Asia/Kolkata'
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

const istFormat = new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' })

/** The date in India as "2027-01-25". */
export const istDateOf = (date) => istFormat.format(date)

/** True for a real calendar date written as YYYY-MM-DD. */
export function isCalendarDate(text) {
  const match = DATE_PATTERN.exec(text)
  if (!match) return false
  const [, year, month, day] = match.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/** The last moment of the day "2027-01-25" in India. */
export const endOfIstDay = (text) => new Date(`${text}T23:59:59.999+05:30`)

/** Whole days from today in India to the date's day in India: 0 today, 1 tomorrow, negative before. */
export function istDaysAhead(date, now = new Date()) {
  const toUtc = (text) => {
    const [year, month, day] = text.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round((toUtc(istDateOf(date)) - toUtc(istDateOf(now))) / DAY_MS)
}
