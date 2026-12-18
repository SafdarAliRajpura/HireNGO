import { describe, expect, it } from 'vitest'
import { emailField, newPassword, requestErrors, signup } from '../data/account.js'
import {
  NGO_ONBOARDING_PATH,
  TALENT_ONBOARDING_PATH,
  accountTypeFrom,
  afterConfirmPath,
  emailProblem,
  newPasswordProblem,
  passwordRefusal,
  requestProblem,
  signUpFailure,
  validateSignUp,
} from './account.js'
import { ApiError } from './api.js'

const COMPLETE = {
  accountType: 'talent',
  name: 'Asha Rao',
  email: ' asha@example.org ',
  password: 'woven threads',
  ageConfirmed: true,
  acceptedTerms: true,
}

describe('validateSignUp', () => {
  it('passes a complete form', () => {
    expect(validateSignUp(COMPLETE)).toEqual({})
  })

  it('asks for everything on an empty form', () => {
    expect(
      validateSignUp({ accountType: '', name: ' ', email: '', password: '', ageConfirmed: false, acceptedTerms: false }),
    ).toEqual({
      accountType: signup.errors.accountTypeMissing,
      name: signup.errors.nameMissing,
      email: emailField.errors.missing,
      password: newPassword.errors.missing,
      ageConfirmed: signup.errors.ageMissing,
      acceptedTerms: signup.errors.termsMissing,
    })
  })

  it('accepts only the two sign-up account types', () => {
    expect(validateSignUp({ ...COMPLETE, accountType: 'staff' })).toEqual({ accountType: signup.errors.accountTypeMissing })
  })

  it('keeps names to 80 characters, not counting spaces around them', () => {
    expect(validateSignUp({ ...COMPLETE, name: ` ${'A'.repeat(80)} ` })).toEqual({})
    expect(validateSignUp({ ...COMPLETE, name: 'A'.repeat(81) })).toEqual({ name: signup.errors.nameTooLong })
  })
})

describe('emailProblem', () => {
  it('catches a missing or incomplete address', () => {
    expect(emailProblem('   ')).toBe(emailField.errors.missing)
    expect(emailProblem('asha@example')).toBe(emailField.errors.invalid)
    expect(emailProblem('asha @example.org')).toBe(emailField.errors.invalid)
    expect(emailProblem(' asha@example.org ')).toBeNull()
  })
})

describe('newPasswordProblem', () => {
  it('needs 10 to 128 characters and nothing else', () => {
    expect(newPasswordProblem('')).toBe(newPassword.errors.missing)
    expect(newPasswordProblem('123456789')).toBe(newPassword.errors.tooShort)
    expect(newPasswordProblem('aaaaaaaaaa')).toBeNull()
    expect(newPasswordProblem('a'.repeat(128))).toBeNull()
    expect(newPasswordProblem('a'.repeat(129))).toBe(newPassword.errors.tooLong)
  })
})

describe('accountTypeFrom', () => {
  it('reads talent or ngo from a link and ignores anything else', () => {
    expect(accountTypeFrom('ngo')).toBe('ngo')
    expect(accountTypeFrom('talent')).toBe('talent')
    expect(accountTypeFrom('staff')).toBe('')
    expect(accountTypeFrom(null)).toBe('')
  })
})

describe('failures', () => {
  it('puts a refused password on the password field', () => {
    const breached = new ApiError('compromised', 400, { code: 'PASSWORD_COMPROMISED' })
    expect(passwordRefusal(breached)).toBe(newPassword.errors.breached)
    expect(signUpFailure(breached)).toEqual({ fields: { password: newPassword.errors.breached }, message: null })
    expect(passwordRefusal(new ApiError('short', 400, { code: 'PASSWORD_TOO_SHORT' }))).toBe(newPassword.errors.tooShort)
    expect(passwordRefusal(new ApiError('other', 400, { code: 'INVALID_TOKEN' }))).toBeNull()
  })

  it('keeps the server’s message for each field it names', () => {
    const fields = { acceptedTerms: 'Accept the Terms of Service and Privacy Policy to continue.' }
    const error = new ApiError('Some details need fixing.', 400, { code: 'VALIDATION_FAILED', fields })
    expect(signUpFailure(error)).toEqual({ fields, message: null })
  })

  it('explains problems that are about no field', () => {
    expect(requestProblem(new ApiError('Could not reach the server.', 0))).toBe(requestErrors.offline)
    expect(requestProblem(new ApiError('Too many requests', 429))).toBe(requestErrors.tooMany)
    expect(signUpFailure(new ApiError('Internal', 500))).toEqual({ fields: {}, message: requestErrors.unknown })
  })
})

describe('afterConfirmPath', () => {
  it('sends a new job seeker or volunteer to onboarding', () => {
    expect(afterConfirmPath('talent')).toBe(TALENT_ONBOARDING_PATH)
    expect(TALENT_ONBOARDING_PATH).toBe('/onboarding/talent')
  })

  it('sends a new NGO account to NGO onboarding', () => {
    expect(afterConfirmPath('ngo')).toBe(NGO_ONBOARDING_PATH)
    expect(NGO_ONBOARDING_PATH).toBe('/onboarding/ngo')
  })

  it('sends any other account to its own area', () => {
    expect(afterConfirmPath('staff')).toBe('/admin')
  })
})
