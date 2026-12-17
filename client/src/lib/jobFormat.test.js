import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  causeOf,
  daysUntil,
  formatCommitment,
  formatDeadline,
  formatPay,
  formatPlace,
  isOpen,
  payParts,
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
