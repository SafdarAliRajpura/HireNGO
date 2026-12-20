import { describe, expect, it } from 'vitest'
import { badgeNames } from '../data/verificationDecisions.js'
import {
  badgeChoices,
  decisionBody,
  decisionFailure,
  emptyDecision,
  isOverdue,
  listNames,
  queueApiPath,
  queueFrom,
  queueSearch,
  validateDecision,
  whenLabel,
  workingDaysBetween,
} from './adminVerifications.js'
import { ApiError } from './api.js'

// Local dates, so the tests do not depend on the machine's time zone.
const day = (year, month, date, hour = 10) => new Date(year, month - 1, date, hour)

describe('the queue in the address', () => {
  it('opens the waiting queue on its first page by default', () => {
    expect(queueFrom(new URLSearchParams())).toEqual({ status: 'pending', page: 1 })
    expect(queueFrom(new URLSearchParams('status=banned&page=-2'))).toEqual({ status: 'pending', page: 1 })
    expect(queueFrom(new URLSearchParams('status=verified&page=3'))).toEqual({ status: 'verified', page: 3 })
  })

  it('builds the API path and the address, leaving out the defaults', () => {
    expect(queueApiPath({ status: 'pending', page: 1 })).toBe('/admin/verifications?status=pending')
    expect(queueApiPath({ status: 'rejected', page: 2 })).toBe('/admin/verifications?status=rejected&page=2')
    expect(queueSearch({ status: 'pending' })).toBe('')
    expect(queueSearch({ status: 'pending', page: 2 })).toBe('?page=2')
    expect(queueSearch({ status: 'verified', page: 1 })).toBe('?status=verified')
  })
})

describe('how long an NGO has waited', () => {
  it('counts the working days after the submission', () => {
    // Friday 15 January 2027 to the Monday, Tuesday and Wednesday after.
    expect(workingDaysBetween(day(2027, 1, 15, 17), day(2027, 1, 15, 18))).toBe(0)
    expect(workingDaysBetween(day(2027, 1, 15, 17), day(2027, 1, 17))).toBe(0)
    expect(workingDaysBetween(day(2027, 1, 15, 17), day(2027, 1, 18))).toBe(1)
    expect(workingDaysBetween(day(2027, 1, 15, 17), day(2027, 1, 20))).toBe(3)
  })

  it('marks a submission overdue after two working days', () => {
    const friday = day(2027, 1, 15, 17)
    expect(isOverdue(friday, day(2027, 1, 19, 9))).toBe(false)
    expect(isOverdue(friday, day(2027, 1, 20, 9))).toBe(true)
    expect(isOverdue(null, day(2027, 1, 20))).toBe(false)
  })

  it('says when in words, and gives a date once it is long ago', () => {
    const now = day(2027, 1, 20)
    expect(whenLabel(day(2027, 1, 20, 8), now)).toBe('today')
    expect(whenLabel(day(2027, 1, 19), now)).toBe('yesterday')
    expect(whenLabel(day(2027, 1, 17), now)).toBe('3 days ago')
    expect(whenLabel(day(2026, 11, 2), now)).toBe('on 2 Nov 2026')
  })
})

describe('the decision', () => {
  it('offers a badge only when its certificate was sent', () => {
    const documents = [{ kind: 'registration' }, { kind: '12ab' }, { kind: 'fcra' }]
    expect(badgeChoices(documents)).toEqual([
      { id: '12a', available: true },
      { id: '80g', available: false },
      { id: 'csr1', available: false },
      { id: 'fcra', available: true },
    ])
  })

  it('needs a reason and a note to send an NGO back or revoke it', () => {
    expect(validateDecision(emptyDecision('approve'))).toEqual({})
    expect(validateDecision({ ...emptyDecision('reject'), note: '   ' })).toEqual({
      reason: 'Pick a reason.',
      note: 'Add a note that tells the NGO what to fix.',
    })
    expect(validateDecision({ decision: 'revoke', badges: [], reason: 'mismatch', note: 'x'.repeat(1001) })).toEqual({
      note: 'Keep the note to 1,000 characters.',
    })
    expect(validateDecision({ decision: 'reject', badges: [], reason: 'other', note: 'Please send a clearer scan.' })).toEqual({})
  })

  it('sends only what each decision takes, with badges in the usual order', () => {
    expect(decisionBody({ decision: 'approve', badges: ['fcra', '12a'], reason: 'other', note: 'x' })).toEqual({ badges: ['12a', 'fcra'] })
    expect(decisionBody({ decision: 'reject', badges: ['12a'], reason: 'unreadable', note: 'Blurred.' })).toEqual({
      reason: 'unreadable',
      note: 'Blurred.',
    })
  })

  it('puts refusals beside their fields, and shows the server’s own words when the NGO changed', () => {
    const refused = new ApiError('Some details need fixing.', 400, {
      code: 'VALIDATION_FAILED',
      fields: { 'badges.0': 'Unknown badge.', note: 'Too long.' },
    })
    expect(decisionFailure(refused)).toEqual({ fields: { badges: 'Unknown badge.', note: 'Too long.' }, message: null })

    const changed = new ApiError('This organization is not waiting for review any more.', 409, { code: 'VERIFICATION_CHANGED' })
    expect(decisionFailure(changed)).toEqual({ fields: {}, message: 'This organization is not waiting for review any more.' })
    expect(decisionFailure(new ApiError('Could not reach the server.', 0)).message).toMatch(/connection/i)
  })

  it('names badges in a list', () => {
    expect(listNames(['12a', '80g', 'fcra'], badgeNames)).toBe('12A, 80G and FCRA')
    expect(listNames(['csr1'], badgeNames)).toBe('CSR-1')
  })
})
