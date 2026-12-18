import mongoose from 'mongoose'
import { currentConsents } from '../constants/legal.js'
import httpError from '../utils/httpError.js'

/**
 * GET /api/v1/sign-in-options (anyone)
 * Returns { google }: whether "Continue with Google" is set up, so the sign-up and log-in pages
 * show the button only when it works.
 */
export function getSignInOptions(req, res) {
  res.set('Cache-Control', 'no-cache')
  res.json({ google: Boolean(req.app.locals.auth?.options?.socialProviders?.google) })
}

/**
 * POST /api/v1/me/account-type (signed in, email confirmed)
 * For an account made with Google, which has no account type yet: sets it to `talent` or `ngo`,
 * with the 18+ confirmation and the Terms and Privacy versions accepted, as email sign-up stores
 * them. Returns { accountType }. The type is set once: 409 ACCOUNT_TYPE_SET afterwards.
 */
export async function setAccountType(req, res) {
  const { accountType } = req.valid.body
  const now = new Date()
  const result = await mongoose.connection.db.collection('users').updateOne(
    // null also matches an account without the field.
    { _id: new mongoose.Types.ObjectId(req.user.id), accountType: null },
    { $set: { accountType, ageConfirmedAt: now, consents: currentConsents(now), updatedAt: now } },
  )
  if (result.matchedCount === 0) {
    throw httpError(409, 'Your account type is already set.', { code: 'ACCOUNT_TYPE_SET' })
  }
  res.json({ accountType })
}
