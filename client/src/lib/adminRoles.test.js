import { describe, expect, it } from 'vitest'
import {
  decisionsFor,
  emptyRoleDecision,
  fieldLabel,
  historyReason,
  isReviewOverdue,
  markParts,
  matchesByField,
  roleDecisionBody,
  roleDecisionFailure,
  roleQueueApiPath,
  roleQueueFrom,
  roleQueueSearch,
  validateRoleDecision,
} from './adminRoles.js'
import { ApiError } from './api.js'

// Local dates, so the tests do not depend on the machine's time zone.
const day = (year, month, date, hour = 10) => new Date(year, month - 1, date, hour)

describe('the queue in the address', () => {
  it('reads the queue and page, falling back to the first page of waiting roles', () => {
    expect(roleQueueFrom(new URLSearchParams('queue=rejected&page=2'))).toEqual({ queue: 'rejected', page: 2 })
    expect(roleQueueFrom(new URLSearchParams('queue=pending&page=-1'))).toEqual({ queue: 'waiting', page: 1 })
  })

  it('writes the API path and the address', () => {
    expect(roleQueueApiPath({ queue: 'waiting', page: 1 })).toBe('/admin/opportunities?queue=waiting')
    expect(roleQueueApiPath({ queue: 'removed', page: 3 })).toBe('/admin/opportunities?queue=removed&page=3')
    expect(roleQueueSearch({ queue: 'waiting' })).toBe('')
    expect(roleQueueSearch({ queue: 'approved', page: 2 })).toBe('?queue=approved&page=2')
  })
})

describe('waiting times', () => {
  it('flags a role that has waited over a working day', () => {
    // Friday to Monday is one working day; to Tuesday, two.
    expect(isReviewOverdue(day(2027, 1, 8), day(2027, 1, 11))).toBe(false)
    expect(isReviewOverdue(day(2027, 1, 8), day(2027, 1, 12))).toBe(true)
    expect(isReviewOverdue(null, day(2027, 1, 12))).toBe(false)
  })
})

describe('where a match was found', () => {
  it('names each part of the role in words', () => {
    expect(fieldLabel('title')).toBe('Title')
    expect(fieldLabel('description.1')).toBe('About the role, paragraph 2')
    expect(fieldLabel('benefits.0')).toBe('Benefits, line 1')
    expect(fieldLabel('skills.4')).toBe('Skills')
    expect(fieldLabel('questions.0.prompt')).toBe('Screening question 1')
    expect(fieldLabel('questions.2.options.1')).toBe('Screening question 3, choice 2')
    expect(fieldLabel('pay')).toBe('Pay')
    expect(fieldLabel(null)).toBeNull()
  })

  it('groups the matches by field, leaving out flags with no words', () => {
    const found = matchesByField([
      { rule: 'fee', field: 'summary', match: 'registration fee' },
      { rule: 'contact', field: 'summary', match: '98765 43210' },
      { rule: 'repeat', field: null, match: null },
    ])
    expect([...found]).toEqual([['summary', ['registration fee', '98765 43210']]])
  })
})

describe('marking the matched words', () => {
  it('marks every occurrence in any case', () => {
    expect(markParts('Pay the Registration Fee. A registration fee is due.', ['registration fee'])).toEqual([
      { text: 'Pay the ', marked: false },
      { text: 'Registration Fee', marked: true },
      { text: '. A ', marked: false },
      { text: 'registration fee', marked: true },
      { text: ' is due.', marked: false },
    ])
  })

  it('joins overlapping matches, and leaves text with none as one part', () => {
    expect(markParts('deposit of ₹2,000', ['deposit of ₹2,000', 'deposit'])).toEqual([{ text: 'deposit of ₹2,000', marked: true }])
    expect(markParts('Teach maths', [])).toEqual([{ text: 'Teach maths', marked: false }])
    expect(markParts('', ['fee'])).toEqual([])
  })
})

describe('decisions', () => {
  it('offers what the role’s status allows', () => {
    expect(decisionsFor('in_review')).toEqual(['approve', 'reject', 'remove'])
    expect(decisionsFor('open')).toEqual(['remove'])
    expect(decisionsFor('paused')).toEqual(['remove'])
    expect(decisionsFor('draft')).toEqual([])
    expect(decisionsFor('closed')).toEqual([])
  })

  it('needs a reason and a note to send back or remove', () => {
    expect(validateRoleDecision(emptyRoleDecision())).toEqual({})
    expect(validateRoleDecision(emptyRoleDecision('reject'))).toEqual({
      reason: 'Pick a reason.',
      note: 'Add a note that tells the NGO what to change.',
    })
    expect(validateRoleDecision({ decision: 'remove', reason: 'fee', note: 'x'.repeat(1001) })).toEqual({
      note: 'Keep the note to 1,000 characters.',
    })
    expect(validateRoleDecision({ decision: 'remove', reason: 'fee', note: ' Asks for a fee. ' })).toEqual({})
  })

  it('sends only what the API takes', () => {
    expect(roleDecisionBody({ decision: 'approve', reason: 'fee', note: 'x' })).toEqual({})
    expect(roleDecisionBody({ decision: 'reject', reason: 'fee', note: 'Take out the fee.' })).toEqual({
      reason: 'fee',
      note: 'Take out the fee.',
    })
  })

  it('explains a refused decision', () => {
    const refused = new ApiError('Check the fields.', 400, { code: 'VALIDATION_FAILED', fields: { note: 'Too long.' } })
    expect(roleDecisionFailure(refused)).toEqual({ fields: { note: 'Too long.' }, message: null })
    const changed = new ApiError('This role is not waiting for review any more.', 409, { code: 'ROLE_CHANGED' })
    expect(roleDecisionFailure(changed)).toEqual({ fields: {}, message: 'This role is not waiting for review any more.' })
    expect(roleDecisionFailure(new ApiError('Could not reach the server.', 0)).message).toMatch(/connection/i)
  })
})

describe('historyReason', () => {
  it('reads a moderator’s reason, and any it does not know as “other”', () => {
    expect(historyReason({ action: 'remove', reasonCode: 'fee', closedReason: null })).toBe('It asks applicants for money.')
    expect(historyReason({ action: 'reject', reasonCode: 'nonsense', closedReason: null })).toBe('Something needs another look.')
  })

  it('reads the NGO’s reason for closing, never as a moderator’s', () => {
    expect(historyReason({ action: 'close', reasonCode: null, closedReason: 'filled' })).toBe('The role was filled.')
    expect(historyReason({ action: 'close', reasonCode: null, closedReason: 'ngo' })).toBe('The NGO is no longer hiring for it.')
  })

  it('is null for a step with no reason', () => {
    expect(historyReason({ action: 'publish', reasonCode: null, closedReason: null })).toBeNull()
    expect(historyReason({ action: 'expire' })).toBeNull()
  })
})
