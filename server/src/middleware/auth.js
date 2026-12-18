import { fromNodeHeaders } from 'better-auth/node'
import httpError from '../utils/httpError.js'

/**
 * The session from the request's cookie, or null without one. Throws 403 ACCOUNT_SUSPENDED for
 * an account that is not active. The sign-in service is on app.locals.auth (see app.js).
 */
async function loadSession(req) {
  const auth = req.app.locals.auth
  if (!auth) throw httpError(503, 'Sign-in is not available right now.')

  const result = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
  if (result?.user.status && result.user.status !== 'active') {
    throw httpError(403, 'This account is suspended. Contact support for help.', { code: 'ACCOUNT_SUSPENDED' })
  }
  return result
}

/**
 * Loads the signed-in user from the session cookie into req.user and req.session.
 * Answers 401 UNAUTHENTICATED without a valid session, and 403 ACCOUNT_SUSPENDED for an
 * account that is not active.
 */
export async function requireUser(req, res, next) {
  const result = await loadSession(req)
  if (!result) throw httpError(401, 'Please sign in to continue.')

  req.user = result.user
  req.session = result.session
  next()
}

/**
 * Like requireUser, but a visitor without a session gets through with req.user and
 * req.session set to null. A suspended account still gets 403 ACCOUNT_SUSPENDED.
 */
export async function optionalUser(req, res, next) {
  const result = await loadSession(req)
  req.user = result?.user ?? null
  req.session = result?.session ?? null
  next()
}

/** After requireUser: only accounts with a confirmed email get through (403 EMAIL_NOT_VERIFIED). */
export function requireVerifiedEmail(req, res, next) {
  if (!req.user?.emailVerified) {
    throw httpError(403, 'Confirm your email address first.', { code: 'EMAIL_NOT_VERIFIED' })
  }
  next()
}
