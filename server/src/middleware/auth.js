import { fromNodeHeaders } from 'better-auth/node'
import httpError from '../utils/httpError.js'

/**
 * Loads the signed-in user from the session cookie into req.user and req.session.
 * Answers 401 UNAUTHENTICATED without a valid session, and 403 ACCOUNT_SUSPENDED for an
 * account that is not active. The sign-in service is on app.locals.auth (see app.js).
 */
export async function requireUser(req, res, next) {
  const auth = req.app.locals.auth
  if (!auth) throw httpError(503, 'Sign-in is not available right now.')

  const result = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
  if (!result) throw httpError(401, 'Please sign in to continue.')
  if (result.user.status && result.user.status !== 'active') {
    throw httpError(403, 'This account is suspended. Contact support for help.', { code: 'ACCOUNT_SUSPENDED' })
  }

  req.user = result.user
  req.session = result.session
  next()
}

/** After requireUser: only accounts with a confirmed email get through (403 EMAIL_NOT_VERIFIED). */
export function requireVerifiedEmail(req, res, next) {
  if (!req.user?.emailVerified) {
    throw httpError(403, 'Confirm your email address first.', { code: 'EMAIL_NOT_VERIFIED' })
  }
  next()
}
