import { login } from '../data/login.js'

// Deliberately simple: something@something.tld, with no spaces. The server has the final say.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Checks the login form before it is sent. Returns { email?, password? } with a message for each problem. */
export function validateLogin({ email, password }) {
  const errors = {}
  const address = email.trim()
  if (!address) errors.email = login.errors.emailMissing
  else if (!EMAIL_PATTERN.test(address)) errors.email = login.errors.emailInvalid
  if (!password) errors.password = login.errors.passwordMissing
  return errors
}

/**
 * Turns a failed sign-in (an ApiError) into { message, field }: field is 'email' when the
 * message is about the details typed in, so the error summary can link to that field.
 */
export function loginFailure(error) {
  if (error.status === 0) return { message: login.errors.offline }
  // Five wrong passwords lock the address for a while; the server's message says how long.
  if (error.code === 'SIGN_IN_LOCKED') return { message: error.message || login.errors.locked }
  if (error.status === 429) return { message: login.errors.tooMany }
  if (error.code === 'EMAIL_NOT_VERIFIED') return { message: login.errors.notVerified, field: 'email' }
  if (error.status === 401) return { message: login.errors.wrongDetails, field: 'email' }
  return { message: login.errors.unknown }
}
