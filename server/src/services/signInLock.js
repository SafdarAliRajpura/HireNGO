import {
  SIGN_IN_FAILURE_WINDOW_MINUTES,
  SIGN_IN_LOCK_MINUTES,
  SIGN_IN_MAX_FAILURES,
} from '../constants/accounts.js'
import SignInFailure from '../models/SignInFailure.js'

const MINUTE_MS = 60 * 1000
const WINDOW_MS = SIGN_IN_FAILURE_WINDOW_MINUTES * MINUTE_MS
const LOCK_MS = SIGN_IN_LOCK_MINUTES * MINUTE_MS

/** The address as the sign-in service compares it: trimmed and lower case. '' for anything else. */
export function signInKey(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : ''
}

/** Whole minutes until the address may try again (rounded up), or 0 when it is not locked. */
export async function lockedMinutes(email, now = new Date()) {
  const key = signInKey(email)
  if (!key) return 0
  const record = await SignInFailure.findOne({ email: key }, { lockedUntil: 1 }).lean()
  if (!record?.lockedUntil || record.lockedUntil <= now) return 0
  return Math.ceil((record.lockedUntil - now) / MINUTE_MS)
}

/**
 * Notes a wrong password for the address. The failures older than the window drop out; the one
 * that makes SIGN_IN_MAX_FAILURES locks the address for SIGN_IN_LOCK_MINUTES and starts the
 * count again. Returns whether the address is now locked.
 */
export async function recordFailure(email, now = new Date()) {
  const key = signInKey(email)
  if (!key) return false
  await SignInFailure.updateOne({ email: key }, { $pull: { failures: { $lte: new Date(now - WINDOW_MS) } } })
  const record = await SignInFailure.findOneAndUpdate(
    { email: key },
    { $push: { failures: now }, $set: { expiresAt: new Date(now.getTime() + WINDOW_MS) } },
    { upsert: true, returnDocument: 'after' },
  ).lean()
  if (record.failures.length < SIGN_IN_MAX_FAILURES) return false
  const lockedUntil = new Date(now.getTime() + LOCK_MS)
  await SignInFailure.updateOne({ email: key }, { $set: { failures: [], lockedUntil, expiresAt: lockedUntil } })
  return true
}

/** Forgets the address's failures and any lock: after a sign-in that worked, or a new password. */
export async function clearFailures(email) {
  const key = signInKey(email)
  if (key) await SignInFailure.deleteOne({ email: key })
}
