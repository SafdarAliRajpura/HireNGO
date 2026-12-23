import { describe, expect, it } from 'vitest'
import { navbar } from '../data/navbar.js'
import { navActions } from './navActions.js'

const ACTIONS = [
  { id: 'post-job', to: '/signup?as=ngo', signedIn: { ngo: '/org' } },
  { id: 'volunteer', to: '/jobs?type=volunteer' },
]

const signedIn = (accountType) => ({ status: 'signedIn', user: { accountType } })
const targets = (actions) => actions.map((action) => [action.id, action.to])

describe('navActions', () => {
  it('sends visitors, and anyone while the session loads, to sign up as an NGO', () => {
    for (const status of ['loading', 'signedOut', 'error', 'suspended']) {
      expect(targets(navActions(ACTIONS, { status, user: null }))).toEqual([
        ['post-job', '/signup?as=ngo'],
        ['volunteer', '/jobs?type=volunteer'],
      ])
    }
  })

  it('sends a signed-in NGO to its area', () => {
    expect(targets(navActions(ACTIONS, signedIn('ngo')))).toEqual([
      ['post-job', '/org'],
      ['volunteer', '/jobs?type=volunteer'],
    ])
  })

  it('hides Post a Job from accounts that cannot post roles', () => {
    expect(targets(navActions(ACTIONS, signedIn('talent')))).toEqual([['volunteer', '/jobs?type=volunteer']])
    expect(targets(navActions(ACTIONS, signedIn('staff')))).toEqual([['volunteer', '/jobs?type=volunteer']])
    expect(targets(navActions(ACTIONS, signedIn(undefined)))).toEqual([['volunteer', '/jobs?type=volunteer']])
  })

  it('works with the real navbar actions', () => {
    expect(targets(navActions(navbar.actions, signedIn('ngo')))[0]).toEqual(['post-job', '/org/opportunities/new'])
  })
})
