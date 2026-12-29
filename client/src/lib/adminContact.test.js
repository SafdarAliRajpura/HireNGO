import { describe, expect, it } from 'vitest'
import { adminContact } from '../data/adminContact.js'
import {
  contactQueueApiPath,
  contactQueueFrom,
  contactQueueSearch,
  isLongMessage,
  otherQueue,
  replyHref,
} from './adminContact.js'

describe('the queue in the address', () => {
  it('reads the queue and page, falling back to the first page of new messages', () => {
    expect(contactQueueFrom(new URLSearchParams('status=handled&page=2'))).toEqual({ status: 'handled', page: 2 })
    expect(contactQueueFrom(new URLSearchParams('status=spam&page=1.5'))).toEqual({ status: 'new', page: 1 })
    expect(contactQueueFrom(new URLSearchParams(''))).toEqual({ status: 'new', page: 1 })
  })

  it('writes the API path and the address', () => {
    expect(contactQueueApiPath({ status: 'new', page: 1 })).toBe('/admin/contact?status=new')
    expect(contactQueueApiPath({ status: 'handled', page: 3 })).toBe('/admin/contact?status=handled&page=3')
    expect(contactQueueSearch({ status: 'new' })).toBe('')
    expect(contactQueueSearch({ status: 'new', page: 2 })).toBe('?page=2')
    expect(contactQueueSearch({ status: 'handled', page: 1 })).toBe('?status=handled')
  })

  it('sends a message to the other queue', () => {
    expect(otherQueue('new')).toBe('handled')
    expect(otherQueue('handled')).toBe('new')
  })
})

describe('a message', () => {
  it('folds long messages and those of many lines', () => {
    expect(isLongMessage('Short and to the point.')).toBe(false)
    expect(isLongMessage('a'.repeat(321))).toBe(true)
    expect(isLongMessage('one\ntwo\nthree\nfour\nfive')).toBe(true)
    expect(isLongMessage()).toBe(false)
  })

  it('replies by email with the reference in the subject', () => {
    const href = replyHref({ email: 'asha+ngo@example.org', reference: 'A1B2C3' }, adminContact.row.replySubject)
    expect(href).toBe('mailto:asha%2Bngo@example.org?subject=Re%3A%20your%20message%20to%20HireNGO%20(Ref.%20A1B2C3)')
  })
})
