import { describe, expect, it } from 'vitest'
import { login } from '../data/login.js'
import { ApiError } from './api.js'
import { loginFailure, validateLogin } from './loginForm.js'

describe('validateLogin', () => {
  it('passes a complete form', () => {
    expect(validateLogin({ email: ' asha@example.org ', password: 'woven threads' })).toEqual({})
  })

  it('asks for both fields', () => {
    expect(validateLogin({ email: '  ', password: '' })).toEqual({
      email: login.errors.emailMissing,
      password: login.errors.passwordMissing,
    })
  })

  it('catches an address without a domain', () => {
    expect(validateLogin({ email: 'asha@example', password: 'x' })).toEqual({ email: login.errors.emailInvalid })
  })
})

describe('loginFailure', () => {
  it.each([
    [new ApiError('Invalid email or password', 401, { code: 'INVALID_EMAIL_OR_PASSWORD' }), login.errors.wrongDetails, 'email'],
    [new ApiError('Email not verified', 403, { code: 'EMAIL_NOT_VERIFIED' }), login.errors.notVerified, 'email'],
    [new ApiError('Too many requests', 429), login.errors.tooMany, undefined],
    [
      new ApiError('Too many wrong passwords for this email address. Try again in 7 minutes, or choose a new password.', 429, {
        code: 'SIGN_IN_LOCKED',
      }),
      'Too many wrong passwords for this email address. Try again in 7 minutes, or choose a new password.',
      undefined,
    ],
    [new ApiError('', 429, { code: 'SIGN_IN_LOCKED' }), login.errors.locked, undefined],
    [new ApiError('Could not reach the server.', 0), login.errors.offline, undefined],
    [new ApiError('Internal', 500, { code: 'INTERNAL' }), login.errors.unknown, undefined],
  ])('explains %s', (error, message, field) => {
    expect(loginFailure(error)).toEqual(field ? { message, field } : { message })
  })
})
