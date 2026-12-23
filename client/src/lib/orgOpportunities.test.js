import { describe, expect, it } from 'vitest'
import { orgOpportunities } from '../data/orgOpportunities.js'
import { ApiError } from './api.js'
import {
  hasPublicPage,
  roleActions,
  roleDateLine,
  roleFailure,
  roleMeta,
  roleNote,
  rolesApiPath,
  rolesQueryFrom,
  rolesSearch,
} from './orgOpportunities.js'

const DAY_MS = 24 * 60 * 60 * 1000
const NOW = new Date('2027-01-10T10:00:00Z').getTime()
const notes = orgOpportunities.role.notes

function role(fields = {}) {
  return {
    status: 'open',
    listed: true,
    type: 'job',
    category: 'education',
    mode: 'on-site',
    location: { city: 'Pune', state: 'Maharashtra' },
    openings: 2,
    deadline: new Date(NOW + 5 * DAY_MS).toISOString(),
    publishedAt: new Date(NOW - 5 * DAY_MS).toISOString(),
    pausedAt: null,
    closedAt: null,
    closedReason: null,
    updatedAt: new Date(NOW - DAY_MS).toISOString(),
    ...fields,
  }
}

describe('the filter and page in the address', () => {
  it('reads them, falling back to every role on page 1', () => {
    expect(rolesQueryFrom(new URLSearchParams('status=paused&page=3'))).toEqual({ status: 'paused', page: 3 })
    expect(rolesQueryFrom(new URLSearchParams('status=live&page=-2'))).toEqual({ status: 'all', page: 1 })
    expect(rolesQueryFrom(new URLSearchParams(''))).toEqual({ status: 'all', page: 1 })
  })

  it('writes only what differs from the defaults', () => {
    expect(rolesSearch({ status: 'all', page: 1 })).toBe('')
    expect(rolesSearch({ status: 'draft' })).toBe('?status=draft')
    expect(rolesSearch({ status: 'all', page: 2 })).toBe('?page=2')
    expect(rolesApiPath('org1', { status: 'in_review', page: 2 })).toBe('/orgs/org1/opportunities?status=in_review&page=2')
  })
})

describe('what a member may do to a role', () => {
  it('follows the status rules', () => {
    expect(roleActions(role({ status: 'draft' }), { now: NOW })).toEqual(['edit', 'delete'])
    expect(roleActions(role(), { now: NOW })).toEqual(['edit', 'pause', 'close', 'duplicate'])
    expect(roleActions(role({ status: 'paused' }), { now: NOW })).toEqual(['edit', 'resume', 'close', 'duplicate'])
    expect(roleActions(role({ status: 'closed' }), { now: NOW })).toEqual(['duplicate'])
    expect(roleActions(role({ status: 'in_review' }), { now: NOW })).toEqual([])
  })

  it('does not offer to resume a role past its deadline', () => {
    const late = role({ status: 'paused', deadline: new Date(NOW - DAY_MS).toISOString() })
    expect(roleActions(late, { now: NOW })).toEqual(['edit', 'close', 'duplicate'])
  })

  it('offers nothing while the organization cannot change', () => {
    expect(roleActions(role(), { canChange: false, now: NOW })).toEqual([])
  })
})

describe('describing a role', () => {
  it('names the cause, pay, place and openings', () => {
    expect(roleMeta(role())).toBe('Education · Paid · Pune · 2 openings')
    expect(roleMeta(role({ type: 'volunteer', mode: 'remote', location: null, openings: 1 }))).toBe(
      'Education · Volunteer · Remote · 1 opening',
    )
  })

  it('leaves out what a half-written draft does not have yet', () => {
    const draft = role({ status: 'draft', category: null, type: null, mode: null, location: null, openings: null })
    expect(roleMeta(draft)).toBe('')
    expect(roleMeta({ ...draft, mode: 'on-site', location: { city: '' } })).toBe('')
    expect(roleMeta({ ...draft, mode: 'on-site', location: { city: 'Pune' } })).toBe('Pune')
    expect(roleMeta({ ...draft, mode: 'remote' })).toBe('Remote')
  })

  it('gives the date that matters for its status', () => {
    expect(roleDateLine(role(), NOW)).toBe('Closes 15 Jan 2027')
    expect(roleDateLine(role({ deadline: new Date(NOW - DAY_MS).toISOString() }), NOW)).toBe('Deadline passed on 9 Jan 2027')
    expect(roleDateLine(role({ status: 'paused', pausedAt: '2027-01-08T10:00:00Z' }), NOW)).toBe('Paused on 8 Jan 2027')
    expect(roleDateLine(role({ status: 'closed', closedAt: '2027-01-07T10:00:00Z', closedReason: 'filled' }), NOW)).toBe(
      'Closed on 7 Jan 2027 · Filled',
    )
    expect(roleDateLine(role({ status: 'draft' }), NOW)).toBe('Last edited 9 Jan 2027')
  })

  it('adds a note when the status needs explaining', () => {
    expect(roleNote(role(), NOW)).toBeNull()
    expect(roleNote(role({ status: 'in_review' }), NOW)).toBe(notes.review)
    expect(roleNote(role({ listed: false }), NOW)).toBe(notes.hidden)
    expect(roleNote(role({ deadline: new Date(NOW - DAY_MS).toISOString() }), NOW)).toBe(notes.pastDeadline)
  })

  it('says why our team sent a draft back or removed a role', () => {
    const sentBack = role({ status: 'draft', listed: false, review: { decision: 'rejected', reasonCode: 'fee', note: 'Take out the fee.' } })
    expect(roleNote(sentBack, NOW)).toBe(notes.sentBack('It asks applicants for money.'))
    const removed = role({ status: 'closed', listed: false, review: { decision: 'removed', reasonCode: 'nonsense', note: null } })
    expect(roleNote(removed, NOW)).toBe(notes.removed('Something needs another look.'))
  })

  it('knows when the public page shows it', () => {
    const closed = { status: 'closed', listed: false, closedAt: new Date(NOW - DAY_MS).toISOString() }
    expect(hasPublicPage(role(), NOW)).toBe(true)
    expect(hasPublicPage(role({ status: 'paused', listed: false }), NOW)).toBe(false)
    expect(hasPublicPage(role(closed), NOW)).toBe(true)
    expect(hasPublicPage(role({ ...closed, publishedAt: null }), NOW)).toBe(false)
    expect(hasPublicPage(role({ ...closed, closedReason: 'removed' }), NOW)).toBe(false)
  })

  it('keeps a closed role’s page for 90 days after it closed', () => {
    const closedDaysAgo = (days) => role({ status: 'closed', listed: false, closedAt: new Date(NOW - days * DAY_MS).toISOString() })
    expect(hasPublicPage(closedDaysAgo(89), NOW)).toBe(true)
    expect(hasPublicPage(closedDaysAgo(91), NOW)).toBe(false)
  })
})

describe('a change that failed', () => {
  it('shows the server’s reason for a refused move, and a general message otherwise', () => {
    const refused = new ApiError('Only a paused role can be resumed.', 409, { code: 'INVALID_TRANSITION' })
    expect(roleFailure(refused)).toBe('Only a paused role can be resumed.')
    expect(roleFailure(new ApiError('Could not reach the server.', 0))).not.toBe('Could not reach the server.')
  })
})
