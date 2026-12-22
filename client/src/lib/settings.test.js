import { afterEach, describe, expect, it, vi } from 'vitest'
import { newPassword, requestErrors } from '../data/account.js'
import { settings } from '../data/settings.js'
import { ApiError } from './api.js'
import {
  changePassword,
  deviceFailure,
  deviceKind,
  deviceName,
  nameProblem,
  passwordChangeFailure,
  saveName,
  signOutDevice,
  tidyName,
  validatePasswordChange,
} from './settings.js'

const reply = (body, status = 200) =>
  vi.fn().mockResolvedValue({ ok: status < 400, status, statusText: 'OK', json: () => Promise.resolve(body) })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the name', () => {
  it('is tidied as the server tidies it', () => {
    expect(tidyName('  Asha   R.  Rao ')).toBe('Asha R. Rao')
  })

  it('must be filled in and fit 80 characters', () => {
    expect(nameProblem('   ')).toBe(settings.details.name.errors.missing)
    expect(nameProblem('a'.repeat(81))).toBe(settings.details.name.errors.tooLong)
    expect(nameProblem(` ${'a'.repeat(80)} `)).toBeNull()
  })

  it('is saved tidied with PATCH /me', async () => {
    const fetch = reply({ user: { name: 'Asha Rao' } })
    vi.stubGlobal('fetch', fetch)

    await expect(saveName('  Asha  Rao ')).resolves.toEqual({ name: 'Asha Rao' })
    expect(fetch).toHaveBeenCalledWith(
      '/api/v1/me',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ name: 'Asha Rao' }) }),
    )
  })
})

describe('changing the password', () => {
  it('needs the current password and a new one that follows the rules and differs', () => {
    expect(validatePasswordChange({ currentPassword: '', newPassword: '' })).toEqual({
      current: settings.password.current.errors.missing,
      next: newPassword.errors.missing,
    })
    expect(validatePasswordChange({ currentPassword: 'old thread 1', newPassword: 'short' })).toEqual({
      next: newPassword.errors.tooShort,
    })
    expect(validatePasswordChange({ currentPassword: 'old thread 1', newPassword: 'old thread 1' })).toEqual({
      next: settings.password.next.same,
    })
    expect(validatePasswordChange({ currentPassword: 'old thread 1', newPassword: 'a new spool 2' })).toEqual({})
  })

  it('goes to the sign-in service, saying whether to sign out other devices', async () => {
    const fetch = reply({ token: null, user: {} })
    vi.stubGlobal('fetch', fetch)

    await changePassword({ currentPassword: 'old thread 1', newPassword: 'a new spool 2', signOutOthers: true })
    expect(fetch).toHaveBeenCalledWith(
      '/api/v1/auth/change-password',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ currentPassword: 'old thread 1', newPassword: 'a new spool 2', revokeOtherSessions: true }),
      }),
    )
  })

  it('puts each refusal on its field', () => {
    expect(passwordChangeFailure(new ApiError('Invalid password', 400, { code: 'INVALID_PASSWORD' }))).toEqual({
      fields: { current: settings.password.current.errors.wrong },
      message: null,
    })
    expect(passwordChangeFailure(new ApiError('Breached', 400, { code: 'PASSWORD_COMPROMISED' }))).toEqual({
      fields: { next: newPassword.errors.breached },
      message: null,
    })
    expect(passwordChangeFailure(new ApiError('Too many', 429))).toEqual({ fields: {}, message: requestErrors.tooMany })
    expect(passwordChangeFailure(new ApiError('Offline', 0))).toEqual({ fields: {}, message: requestErrors.offline })
  })
})

describe('devices', () => {
  it('are named from their browser and system', () => {
    expect(deviceName({ browser: 'Chrome', os: 'Windows' })).toBe('Chrome on Windows')
    expect(deviceName({ browser: 'Firefox', os: null })).toBe('Firefox')
    expect(deviceName({ browser: null, os: 'Android' })).toBe('Android')
    expect(deviceName({ browser: null, os: null })).toBe('Unknown device')
  })

  it('get a phone, tablet or computer picture', () => {
    expect(deviceKind({ os: 'iPhone' })).toBe('phone')
    expect(deviceKind({ os: 'Android' })).toBe('phone')
    expect(deviceKind({ os: 'iPad' })).toBe('tablet')
    expect(deviceKind({ os: 'Windows' })).toBe('computer')
    expect(deviceKind({ os: null })).toBe('computer')
  })

  it('are signed out with DELETE, which returns the devices left', async () => {
    const fetch = reply({ sessions: [{ id: 'a' }] })
    vi.stubGlobal('fetch', fetch)

    await expect(signOutDevice('65f0c0ffee')).resolves.toEqual([{ id: 'a' }])
    expect(fetch).toHaveBeenCalledWith('/api/v1/me/sessions/65f0c0ffee', expect.objectContaining({ method: 'DELETE' }))
  })

  it('count one already signed out as done', () => {
    expect(deviceFailure(new ApiError('Gone', 404, { code: 'SESSION_NOT_FOUND' }))).toBeNull()
    expect(deviceFailure(new ApiError('Offline', 0))).toBe(requestErrors.offline)
  })
})
