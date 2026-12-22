import { describe, expect, it } from 'vitest'
import { team } from '../data/team.js'
import { ApiError } from './api.js'
import {
  canManageTeam,
  closeNameProblem,
  invitePath,
  inviteStep,
  loginFromInvite,
  memberActions,
  signupFromInvite,
  teamFailure,
  validateInvite,
  welcomeFromInvite,
} from './team.js'

const member = (role, you = false) => ({ userId: role, name: 'Ravi Kumar', email: 'ravi@example.org', role, you })

describe('memberActions', () => {
  it('lets the owner change, promote to owner and remove anyone else', () => {
    expect(memberActions(member('recruiter'), 'owner')).toEqual(['makeAdmin', 'makeOwner', 'remove'])
    expect(memberActions(member('admin'), 'owner')).toEqual(['makeRecruiter', 'makeOwner', 'remove'])
  })

  it('lets an admin change and remove others, but never touch the owner', () => {
    expect(memberActions(member('recruiter'), 'admin')).toEqual(['makeAdmin', 'remove'])
    expect(memberActions(member('admin'), 'admin')).toEqual(['makeRecruiter', 'remove'])
    expect(memberActions(member('owner'), 'admin')).toEqual([])
  })

  it('gives a recruiter nothing to do to others (N-10)', () => {
    expect(memberActions(member('admin'), 'recruiter')).toEqual([])
    expect(memberActions(member('owner'), 'recruiter')).toEqual([])
  })

  it('lets anyone but the owner leave', () => {
    expect(memberActions(member('recruiter', true), 'recruiter')).toEqual(['leave'])
    expect(memberActions(member('admin', true), 'admin')).toEqual(['leave'])
    expect(memberActions(member('owner', true), 'owner')).toEqual([])
  })

  it('knows who manages the team', () => {
    expect(['owner', 'admin', 'recruiter'].map(canManageTeam)).toEqual([true, true, false])
  })
})

describe('validateInvite', () => {
  it('needs an address that looks like one, and a role', () => {
    expect(validateInvite({ email: '  ', role: '' })).toEqual({
      email: team.invite.errors.emailMissing,
      role: team.invite.errors.roleMissing,
    })
    expect(validateInvite({ email: 'ravi@', role: 'owner' })).toEqual({
      email: team.invite.errors.emailInvalid,
      role: team.invite.errors.roleMissing,
    })
    expect(validateInvite({ email: ' ravi@example.org ', role: 'admin' })).toEqual({})
  })
})

describe('inviteStep', () => {
  const invite = { status: 'pending', email: 'ravi@example.org' }
  const signedIn = (user) => ({ status: 'signedIn', user: { email: 'ravi@example.org', accountType: 'ngo', ...user } })

  it('says when the invite no longer works', () => {
    expect(inviteStep({ ...invite, status: 'expired' }, signedIn())).toBe('expired')
    expect(inviteStep({ ...invite, status: 'accepted' }, signedIn())).toBe('accepted')
  })

  it('picks what the person needs to do next', () => {
    expect(inviteStep(invite, { status: 'signedOut', user: null })).toBe('signedOut')
    expect(inviteStep(invite, signedIn({ email: 'asha@example.org' }))).toBe('wrongEmail')
    expect(inviteStep(invite, signedIn({ accountType: null }))).toBe('noType')
    expect(inviteStep(invite, signedIn({ accountType: 'talent' }))).toBe('wrongType')
    expect(inviteStep(invite, signedIn({ email: 'Ravi@Example.org' }))).toBe('ready')
  })
})

describe('links from an invite', () => {
  const token = 'abc_DEF-123'

  it('signs up an NGO account with the invited address, coming back to the invite', () => {
    const url = new URL(signupFromInvite({ email: 'ravi+team@example.org' }, token), 'https://hirengo.test')
    expect(url.pathname).toBe('/signup')
    expect(Object.fromEntries(url.searchParams)).toEqual({ as: 'ngo', email: 'ravi+team@example.org', next: `/invite/${token}` })
  })

  it('logs in, or chooses the account type, and comes back to the invite', () => {
    expect(invitePath(token)).toBe('/invite/abc_DEF-123')
    expect(loginFromInvite(token)).toBe('/login?next=%2Finvite%2Fabc_DEF-123')
    expect(welcomeFromInvite(token)).toBe('/welcome?as=ngo&next=%2Finvite%2Fabc_DEF-123')
  })
})

describe('teamFailure', () => {
  it('puts field problems on the form’s fields', () => {
    const error = new ApiError('Taken', 409, { code: 'INVITE_PENDING', fields: { email: 'An invite is already waiting.' } })
    expect(teamFailure(error, ['email', 'role'])).toEqual({ fields: { email: 'An invite is already waiting.' }, message: null })
  })

  it('shows the server’s message for refusals it explains, and a general one otherwise', () => {
    const full = new ApiError('A team can have up to 25 members, and yours is full.', 409, { code: 'TEAM_FULL' })
    expect(teamFailure(full)).toEqual({ fields: {}, message: full.message })
    expect(teamFailure(new ApiError('Boom', 500)).message).not.toBe('Boom')
  })
})

describe('closeNameProblem', () => {
  const name = 'Seva Shiksha Trust'

  it('accepts the name in any case, with spaces tidied', () => {
    expect(closeNameProblem(name, name)).toBeNull()
    expect(closeNameProblem('  seva   SHIKSHA trust ', name)).toBeNull()
  })

  it('asks for the name when nothing is typed', () => {
    expect(closeNameProblem('   ', name)).toBe(team.close.errors.missing)
  })

  it('shows the name to type when it does not match', () => {
    expect(closeNameProblem('Seva Trust', name)).toBe('Type the name exactly as it is shown: Seva Shiksha Trust')
  })
})
