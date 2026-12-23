import { describe, expect, it } from 'vitest'
import { savedRoles } from '../data/savedRoles.js'
import { formatDate } from './jobFormat.js'
import { SAVED_PAGE, groupSaved, saveMode, savedFailure, savedRolePath, savedStateNote } from './savedRoles.js'

describe('saveMode', () => {
  it('lets job seekers save, asks visitors to log in and hides the button from other accounts', () => {
    expect(saveMode({ status: 'signedIn', user: { accountType: 'talent' } })).toBe('talent')
    expect(saveMode({ status: 'signedOut', user: null })).toBe('guest')
    expect(saveMode({ status: 'loading', user: null })).toBe('loading')
    expect(saveMode({ status: 'signedIn', user: { accountType: 'ngo' } })).toBe('none')
    expect(saveMode({ status: 'signedIn', user: { accountType: 'staff' } })).toBe('none')
    expect(saveMode({ status: 'signedIn', user: { accountType: null } })).toBe('none')
    expect(saveMode({ status: 'suspended', user: null })).toBe('none')
    expect(saveMode({ status: 'error', user: null })).toBe('none')
  })
})

describe('savedRolePath', () => {
  it('builds the path for one role, and the page lives in the talent workroom', () => {
    expect(savedRolePath('6b2b48c819204c923c21906e')).toBe('/me/saved/6b2b48c819204c923c21906e')
    expect(savedRolePath('a/b')).toBe('/me/saved/a%2Fb')
    expect(SAVED_PAGE).toBe('/app/saved')
  })
})

describe('groupSaved', () => {
  const items = [
    { _id: 'a', state: 'open' },
    { _id: 'b', state: 'closed' },
    { _id: 'c', state: 'open' },
    { _id: 'd', state: 'unavailable' },
  ]

  it('splits open roles from the rest, in order', () => {
    const { open, closed } = groupSaved(items, () => true)
    expect(open.map((item) => item._id)).toEqual(['a', 'c'])
    expect(closed.map((item) => item._id)).toEqual(['b', 'd'])
  })

  it('leaves out roles unsaved since the page loaded', () => {
    const { open, closed } = groupSaved(items, (id) => id !== 'a' && id !== 'd')
    expect(open.map((item) => item._id)).toEqual(['c'])
    expect(closed.map((item) => item._id)).toEqual(['b'])
  })
})

describe('savedStateNote', () => {
  const { states } = savedRoles.page

  it('says when a closed role closed', () => {
    const item = { state: 'closed', status: 'closed', closedAt: '2026-12-01T10:00:00.000Z', deadline: '2026-12-20T00:00:00.000Z' }
    expect(savedStateNote(item)).toBe(states.closedOn(formatDate(item.closedAt)))
  })

  it('takes the closing date for a role past it that nobody closed', () => {
    const item = { state: 'closed', status: 'open', deadline: '2026-12-20T00:00:00.000Z' }
    expect(savedStateNote(item)).toBe(states.closedOn(formatDate(item.deadline)))
  })

  it('explains a role with no page right now', () => {
    expect(savedStateNote({ state: 'unavailable' })).toBe(states.unavailable)
  })
})

describe('savedFailure', () => {
  it('passes on the limit message, explains a role that closed, and falls back to a retry hint', () => {
    expect(savedFailure({ code: 'SAVED_LIMIT', message: 'You can save up to 200 roles.' })).toBe('You can save up to 200 roles.')
    expect(savedFailure({ status: 404, code: 'NOT_FOUND' })).toBe(savedRoles.notices.notOpen)
    expect(savedFailure({ status: 0 })).toBe(savedRoles.notices.failed)
    expect(savedFailure(undefined)).toBe(savedRoles.notices.failed)
  })
})
