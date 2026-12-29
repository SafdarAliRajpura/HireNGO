import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  causeOf,
  creditAnswer,
  daysUntil,
  fellowshipStipendParts,
  formatCohortStart,
  formatCommitment,
  formatCredit,
  formatDay,
  formatDeadline,
  formatDuration,
  formatFellowshipStipend,
  formatMonths,
  formatPay,
  formatPlace,
  formatStipend,
  isOpen,
  openToLabels,
  payParts,
  rolePath,
  stipendParts,
} from './jobFormat.js'

// A fixed "now": 10 January 2027, mid-morning local time.
const NOW = new Date(2027, 0, 10, 10, 0, 0)
const inDays = (days, hour = 23) => new Date(2027, 0, 10 + days, hour, 59, 0).toISOString()

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('pay', () => {
  it('shows a range with its period', () => {
    expect(payParts({ min: 28000, max: 34000, period: 'month' })).toEqual({
      amount: '₹28,000–₹34,000',
      period: 'a month',
    })
    expect(formatPay({ min: 28000, max: 34000, period: 'month' })).toBe('₹28,000–₹34,000 a month')
  })

  it('shows one amount when there is no range', () => {
    expect(formatPay({ min: 12000, period: 'month' })).toBe('₹12,000 a month')
    expect(formatPay({ min: 500000, max: 500000, period: 'year' })).toBe('₹5,00,000 a year')
  })

  it('shows nothing for a volunteer role', () => {
    expect(payParts(undefined)).toBeNull()
    expect(formatPay(undefined)).toBeNull()
  })
})

describe('place and commitment', () => {
  it('names the city and work mode', () => {
    expect(formatPlace({ mode: 'hybrid', location: { city: 'Bengaluru' } })).toBe('Bengaluru · Hybrid')
  })

  it('says Remote for remote roles or a missing city', () => {
    expect(formatPlace({ mode: 'remote', location: { city: 'Pune' } })).toBe('Remote')
    expect(formatPlace({ mode: 'on-site' })).toBe('Remote')
  })

  it('adds weekly hours when set', () => {
    expect(formatCommitment({ commitment: 'full-time' })).toBe('Full-time')
    expect(formatCommitment({ commitment: 'flexible', hoursPerWeek: 4 })).toBe('Flexible hours · 4 hrs a week')
  })

  it('falls back to a neutral cause for an unknown id', () => {
    expect(causeOf('education').label).toBe('Education')
    expect(causeOf('space')).toMatchObject({ id: 'space', label: 'space', icon: null })
  })
})

describe('deadlines', () => {
  it('counts whole calendar days', () => {
    expect(daysUntil(inDays(0, 1))).toBe(0)
    expect(daysUntil(inDays(1, 0))).toBe(1)
    expect(daysUntil(inDays(-1))).toBe(-1)
  })

  it('knows when a role is open', () => {
    expect(isOpen({ status: 'open', deadline: inDays(3) })).toBe(true)
    expect(isOpen({ status: 'closed', deadline: inDays(3) })).toBe(false)
    expect(isOpen({ status: 'open', deadline: inDays(-1) })).toBe(false)
  })

  it.each([
    [0, { text: 'Closes today', soon: true, closed: false }],
    [1, { text: 'Closes in 1 day', soon: true, closed: false }],
    [7, { text: 'Closes in 7 days', soon: true, closed: false }],
  ])('flags a role closing in %i days', (days, expected) => {
    expect(formatDeadline({ status: 'open', deadline: inDays(days) })).toEqual(expected)
  })

  it('shows the date for later deadlines', () => {
    expect(formatDeadline({ status: 'open', deadline: inDays(30) })).toEqual({
      text: 'Apply by 9 Feb 2027',
      soon: false,
      closed: false,
    })
  })

  it('says applications are closed once the role closes', () => {
    expect(formatDeadline({ status: 'closed', deadline: inDays(30) })).toEqual({
      text: 'Applications closed',
      soon: false,
      closed: true,
    })
  })
})

describe('internship terms', () => {
  it('links an internship to /internships and any other role to /jobs', () => {
    expect(rolePath({ type: 'internship', slug: 'shelter-intern' })).toBe('/internships/shelter-intern')
    expect(rolePath({ type: 'job', slug: 'teacher' })).toBe('/jobs/teacher')
    expect(rolePath({ type: 'volunteer', slug: 'buddy' })).toBe('/jobs/buddy')
  })

  it('reads the stipend a month, unpaid, or nothing before the NGO says', () => {
    expect(stipendParts({ paid: true, stipend: 8000 })).toEqual({ amount: '₹8,000', period: 'a month' })
    expect(formatStipend({ paid: true, stipend: 12000 })).toBe('₹12,000 a month')
    expect(formatStipend({ paid: false })).toBe('Unpaid')
    expect(stipendParts({ paid: false, stipend: 5000 })).toBeNull()
    expect(formatStipend({ paid: true })).toBeNull()
    expect(formatStipend(null)).toBeNull()
  })

  it('reads the length in weeks or months', () => {
    expect(formatDuration({ duration: 6, durationUnit: 'weeks' })).toBe('6 weeks')
    expect(formatDuration({ duration: 1, durationUnit: 'months' })).toBe('1 month')
    expect(formatDuration({ duration: 1, durationUnit: 'weeks' })).toBe('1 week')
    expect(formatDuration({ duration: 3 })).toBe('3 months')
    expect(formatDuration({})).toBeNull()
  })

  it('reads academic credit, with the number when it is known', () => {
    expect(formatCredit({ credit: true, credits: 4 })).toBe('4 academic credits')
    expect(formatCredit({ credit: true, credits: 1 })).toBe('1 academic credit')
    expect(formatCredit({ credit: true })).toBe('Academic credit')
    expect(formatCredit({ credit: false, credits: 4 })).toBeNull()
    expect(creditAnswer({ credit: true, credits: 2 })).toBe('2 credits')
    expect(creditAnswer({ credit: true })).toBe('Offered')
    expect(creditAnswer({ credit: false })).toBe('Not offered')
  })
})

describe('fellowship terms', () => {
  it('links a fellowship to /fellowships', () => {
    expect(rolePath({ type: 'fellowship', slug: 'rural-health-fellow' })).toBe('/fellowships/rural-health-fellow')
  })

  it('reads the stipend a month, or nothing before the NGO says', () => {
    expect(fellowshipStipendParts({ stipend: 22000 })).toEqual({ amount: '₹22,000', period: 'a month' })
    expect(formatFellowshipStipend({ stipend: 30000 })).toBe('₹30,000 a month')
    expect(formatFellowshipStipend({})).toBeNull()
    expect(fellowshipStipendParts(null)).toBeNull()
  })

  it('reads the length in months', () => {
    expect(formatMonths({ months: 18 })).toBe('18 months')
    expect(formatMonths({})).toBeNull()
  })

  it('reads the cohort start as the same day wherever the reader is', () => {
    expect(formatDay('2027-03-01')).toBe('1 Mar 2027')
    expect(formatCohortStart({ startDate: '2027-12-31' })).toBe('31 Dec 2027')
    expect(formatCohortStart({})).toBeNull()
  })

  it('names who can apply', () => {
    expect(openToLabels({ openTo: ['students', 'professionals'] })).toEqual(['Final-year students', 'Working professionals'])
    expect(openToLabels(null)).toEqual([])
  })
})
