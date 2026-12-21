import { emailField, newPassword, requestErrors, signup } from '../data/account.js'
import { sendJson } from './api.js'
import { WELCOME_PATH, homeFor } from './appAreas.js'
import { LOGIN_PATH, safeNextPath } from './nextPath.js'

// The public account pages, their calls to the sign-in API (/api/v1/auth, Better Auth) and the
// checks their forms run before sending. The server has the final say on every rule.

export const SIGNUP_PATH = '/signup'
export const VERIFY_EMAIL_PATH = '/verify-email'
export const FORGOT_PASSWORD_PATH = '/forgot-password'
export const RESET_PASSWORD_PATH = '/reset-password'
export const TALENT_ONBOARDING_PATH = '/onboarding/talent'
export const NGO_ONBOARDING_PATH = '/onboarding/ngo'

export const ACCOUNT_TYPES = ['talent', 'ngo']
export const NAME_MAX_LENGTH = 80
export const PASSWORD_MIN_LENGTH = 10
export const PASSWORD_MAX_LENGTH = 128
// The server sends at most one confirmation email a minute.
export const RESEND_WAIT_SECONDS = 60

// Deliberately simple: something@something.tld, with no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Where each kind of account goes once its email is confirmed (docs/MVP_SPEC.md, A1 and B1).
const ONBOARDING = { talent: TALENT_ONBOARDING_PATH, ngo: NGO_ONBOARDING_PATH }

/** Where someone lands once their email is confirmed: their onboarding, otherwise their own area. */
export function afterConfirmPath(accountType) {
  return ONBOARDING[accountType] ?? homeFor(accountType)
}

/**
 * Where a confirmation link returns to: /verify-email, with ?next= when the person should go on
 * to a particular page afterwards (a team invite, say) rather than to onboarding.
 */
export function confirmCallback(next) {
  const path = safeNextPath(next)
  return path ? `${VERIFY_EMAIL_PATH}?next=${encodeURIComponent(path)}` : VERIFY_EMAIL_PATH
}

/** The account type named in a link such as /signup?as=ngo, or '' when it names none. */
export function accountTypeFrom(value) {
  return ACCOUNT_TYPES.includes(value) ? value : ''
}

/** The problem with an email address, or null. */
export function emailProblem(value) {
  const address = value.trim()
  if (!address) return emailField.errors.missing
  if (!EMAIL_PATTERN.test(address)) return emailField.errors.invalid
  return null
}

/** The problem with a new password, or null: 10 to 128 characters and no other rules. */
export function newPasswordProblem(value) {
  if (!value) return newPassword.errors.missing
  if (value.length < PASSWORD_MIN_LENGTH) return newPassword.errors.tooShort
  if (value.length > PASSWORD_MAX_LENGTH) return newPassword.errors.tooLong
  return null
}

/** Checks the sign-up form. Returns a message for each field with a problem. */
export function validateSignUp({ accountType, name, email, password, ageConfirmed, acceptedTerms }) {
  const errors = {}
  if (!ACCOUNT_TYPES.includes(accountType)) errors.accountType = signup.errors.accountTypeMissing
  const trimmed = name.trim()
  if (!trimmed) errors.name = signup.errors.nameMissing
  else if (trimmed.length > NAME_MAX_LENGTH) errors.name = signup.errors.nameTooLong
  const emailError = emailProblem(email)
  if (emailError) errors.email = emailError
  const passwordError = newPasswordProblem(password)
  if (passwordError) errors.password = passwordError
  if (!ageConfirmed) errors.ageConfirmed = signup.errors.ageMissing
  if (!acceptedTerms) errors.acceptedTerms = signup.errors.termsMissing
  return errors
}

/** A message for a failed request that is about no field in particular. */
export function requestProblem(error) {
  if (error.status === 0) return requestErrors.offline
  if (error.status === 429) return requestErrors.tooMany
  return requestErrors.unknown
}

/** A refused new password (sign-up or reset) as a message for its field, or null. */
export function passwordRefusal(error) {
  if (error.code === 'PASSWORD_COMPROMISED') return newPassword.errors.breached
  if (error.code === 'PASSWORD_TOO_SHORT') return newPassword.errors.tooShort
  if (error.code === 'PASSWORD_TOO_LONG') return newPassword.errors.tooLong
  return null
}

/**
 * Turns a failed sign-up (an ApiError) into { fields, message }: fields holds messages for
 * particular fields, message one for the form as a whole (or null).
 */
export function signUpFailure(error) {
  const password = passwordRefusal(error)
  if (password) return { fields: { password }, message: null }
  if (error.code === 'INVALID_EMAIL') return { fields: { email: emailField.errors.invalid }, message: null }
  if (error.code === 'VALIDATION_FAILED' && error.fields) return { fields: { ...error.fields }, message: null }
  return { fields: {}, message: requestProblem(error) }
}

/**
 * Creates an account; the server emails a confirmation link that opens /verify-email, which goes
 * on to `next` when that is a page on this site.
 */
export function signUp({ accountType, name, email, password, ageConfirmed, acceptedTerms }, { next = null } = {}) {
  return sendJson('/auth/sign-up/email', {
    accountType,
    name: name.trim(),
    email: email.trim(),
    password,
    ageConfirmed,
    acceptedTerms,
    callbackURL: confirmCallback(next),
  })
}

/**
 * Asks for a new confirmation link, which goes on to `next` like the first. The answer is the
 * same whether or not the address has an account.
 */
export function resendConfirmation(email, { next = null } = {}) {
  return sendJson('/auth/send-verification-email', { email: email.trim(), callbackURL: confirmCallback(next) })
}

/** Asks for a password reset link. The answer is the same whether or not the address has an account. */
export function requestPasswordReset(email) {
  return sendJson('/auth/request-password-reset', { email: email.trim(), redirectTo: RESET_PASSWORD_PATH })
}

/** Sets a new password with the token from a reset link. */
export function resetPassword(token, password) {
  return sendJson('/auth/reset-password', { token, newPassword: password })
}

/** A query string such as "?as=ngo" from the values that are set, or "". */
function query(values) {
  const params = new URLSearchParams(Object.entries(values).filter(([, value]) => value))
  const text = params.toString()
  return text ? `?${text}` : ''
}

/**
 * The body that starts Google sign-in. A new account comes back to /welcome to choose its type
 * (?as=ngo picks NGO first); an existing one also comes back to /welcome, which sends it on to
 * `next` or its home, and so does a new one once it has chosen. If Google sign-in fails, Better
 * Auth sends the person to /login?error=.
 */
export function googleSignInBody({ accountType = '', next = null } = {}) {
  return {
    provider: 'google',
    callbackURL: `${WELCOME_PATH}${query({ next: safeNextPath(next) })}`,
    newUserCallbackURL: `${WELCOME_PATH}${query({ as: accountTypeFrom(accountType), next: safeNextPath(next) })}`,
    errorCallbackURL: LOGIN_PATH,
  }
}

/** Asks the API for Google's sign-in page, then opens it. */
export async function startGoogleSignIn(options) {
  const { url } = await sendJson('/auth/sign-in/social', googleSignInBody(options))
  window.location.assign(url)
}

/** Checks the /welcome form: the account type, the 18+ box and the Terms box. */
export function validateAccountChoice({ accountType, ageConfirmed, acceptedTerms }) {
  const errors = {}
  if (!ACCOUNT_TYPES.includes(accountType)) errors.accountType = signup.errors.accountTypeMissing
  if (!ageConfirmed) errors.ageConfirmed = signup.errors.ageMissing
  if (!acceptedTerms) errors.acceptedTerms = signup.errors.termsMissing
  return errors
}

/** Sets the account type of an account made with Google, with the 18+ and terms consents. */
export function chooseAccountType({ accountType, ageConfirmed, acceptedTerms }) {
  return sendJson('/me/account-type', { accountType, ageConfirmed, acceptedTerms })
}
