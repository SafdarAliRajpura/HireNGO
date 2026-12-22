import mongoose from 'mongoose'
import httpError from '../utils/httpError.js'
import { describeDevice } from '../utils/userAgent.js'

// At most this many devices are listed: this one, then the most recently used.
const MAX_SESSIONS = 50

const collection = (name) => mongoose.connection.db.collection(name)
const { ObjectId } = mongoose.Types

const noSuchSession = () => httpError(404, 'That device is already signed out.', { code: 'SESSION_NOT_FOUND' })

/** A session as the app sees it: the device, when it signed in and was last used. Never its token. */
function sessionView(row, currentId) {
  return {
    id: row._id.toString(),
    ...describeDevice(row.userAgent),
    signedInAt: row.createdAt,
    lastActiveAt: row.updatedAt ?? row.createdAt,
    current: row._id.toString() === currentId,
  }
}

/** The account's sessions that have not expired, the one making the request first. */
async function listSessions(req) {
  const currentId = String(req.session.id)
  const userId = new ObjectId(req.user.id)
  const fields = { projection: { userAgent: 1, createdAt: 1, updatedAt: 1 } }
  const live = { userId, expiresAt: { $gt: new Date() } }
  const [current, others] = await Promise.all([
    collection('sessions').findOne({ ...live, _id: new ObjectId(currentId) }, fields),
    collection('sessions')
      .find({ ...live, _id: { $ne: new ObjectId(currentId) } }, fields)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(MAX_SESSIONS - 1)
      .toArray(),
  ])
  return [current, ...others].filter(Boolean).map((row) => sessionView(row, currentId))
}

/**
 * GET /api/v1/me/security (signed in)
 * How the account signs in and where: { password, google, sessions }. password is true when it
 * has a password (a Google account has none until it sets one through a reset link), google when
 * Google is linked. sessions lists the devices signed in, each { id, browser, os, signedInAt,
 * lastActiveAt, current }.
 */
export async function getSecurity(req, res) {
  const userId = new ObjectId(req.user.id)
  const [password, google, sessions] = await Promise.all([
    collection('accounts').countDocuments({ userId, providerId: 'credential', password: { $type: 'string', $ne: '' } }),
    collection('accounts').countDocuments({ userId, providerId: 'google' }),
    listSessions(req),
  ])
  res.set('Cache-Control', 'no-store')
  res.json({ password: password > 0, google: google > 0, sessions })
}

/**
 * DELETE /api/v1/me/sessions/:sessionId (signed in)
 * Signs out one of the account's other devices and returns { sessions } as they are afterwards.
 * The device making the request signs out through the sign-in service instead (400
 * CURRENT_SESSION). Without a cookie cache or secondary storage in the sign-in setup, removing
 * the session record is what signs that device out, on its next request.
 */
export async function signOutDevice(req, res) {
  const { sessionId } = req.params
  if (!mongoose.isValidObjectId(sessionId)) throw noSuchSession()
  if (sessionId === String(req.session.id)) {
    throw httpError(400, 'This is the device you are using. Sign out from the account menu instead.', {
      code: 'CURRENT_SESSION',
    })
  }
  const { deletedCount } = await collection('sessions').deleteOne({
    _id: new ObjectId(sessionId),
    userId: new ObjectId(req.user.id),
  })
  if (deletedCount === 0) throw noSuchSession()
  res.json({ sessions: await listSessions(req) })
}
