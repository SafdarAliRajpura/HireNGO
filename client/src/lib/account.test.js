import { describe, expect, it } from 'vitest'
import { emailField, newPassword, requestErrors, signup } from '../data/account.js'
import {
  NGO_ONBOARDING_PATH,
  TALENT_ONBOARDING_PATH,
  accountTypeFrom,
  afterConfirmPath,
  confirmCallback,
  emailProblem,
  googleSignInBody,
  newPasswordProblem,
  passwordRefusal,
  requestProblem,
  signUpFailure,
  validateAccountChoice,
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

  it('sends an account made with Google to choose its type first', () => {
    expect(afterConfirmPath(null)).toBe('/welcome')
  })
})

describe('googleSignInBody', () => {
  it('brings new accounts to /welcome to choose their type, and failures to /login', () => {
    expect(googleSignInBody()).toEqual({
      provider: 'google',
      callbackURL: '/welcome',
      newUserCallbackURL: '/welcome',
      errorCallbackURL: '/login',
    })
  })

  it('picks the NGO card first when the person came to sign up as an NGO', () => {
    expect(googleSignInBody({ accountType: 'ngo' }).newUserCallbackURL).toBe('/welcome?as=ngo')
    expect(googleSignInBody({ accountType: 'staff' }).newUserCallbackURL).toBe('/welcome')
  })

  it('keeps a return link on this site only', () => {
    expect(googleSignInBody({ next: '/org/team?tab=invites' }).callbackURL).toBe('/welcome?next=%2Forg%2Fteam%3Ftab%3Dinvites')
    expect(googleSignInBody({ next: 'https://evil.example/' }).callbackURL).toBe('/welcome')
    expect(googleSignInBody({ next: '//evil.example' }).callbackURL).toBe('/welcome')
  })

  it('brings a new account back to the return link once it has chosen its type', () => {
    expect(googleSignInBody({ accountType: 'ngo', next: '/invite/abc' }).newUserCallbackURL).toBe(
      '/welcome?as=ngo&next=%2Finvite%2Fabc',
    )
    expect(googleSignInBody({ next: 'https://evil.example/' }).newUserCallbackURL).toBe('/welcome')
  })
})

describe('confirmCallback', () => {
  it('returns to /verify-email, carrying a return link on this site only', () => {
    expect(confirmCallback()).toBe('/verify-email')
    expect(confirmCallback('/invite/abc')).toBe('/verify-email?next=%2Finvite%2Fabc')
    expect(confirmCallback('https://evil.example/')).toBe('/verify-email')
  })
})

describe('validateAccountChoice', () => {
  it('asks for the type, the 18+ box and the Terms box', () => {
    expect(validateAccountChoice({ accountType: '', ageConfirmed: false, acceptedTerms: false })).toEqual({
      accountType: signup.errors.accountTypeMissing,
      ageConfirmed: signup.errors.ageMissing,
      acceptedTerms: signup.errors.termsMissing,
    })
    expect(validateAccountChoice({ accountType: 'staff', ageConfirmed: true, acceptedTerms: true })).toEqual({
      accountType: signup.errors.accountTypeMissing,
    })
    expect(validateAccountChoice({ accountType: 'ngo', ageConfirmed: true, acceptedTerms: true })).toEqual({})
  })
})
