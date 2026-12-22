import mongoose from 'mongoose'

// The fields of the signed-in account that the app may see.
const PUBLIC_FIELDS = [
  'id',
  'name',
  'email',
  'emailVerified',
  'image',
  'accountType',
  'staffRole',
  'status',
  'twoFactorEnabled',
  'createdAt',
]

function publicUser(user) {
  return Object.fromEntries(PUBLIC_FIELDS.map((field) => [field, user[field] ?? null]))
}

/**
 * GET /api/v1/me (signed in)
 * Returns { user } with the account's public fields.
 */
export function getMe(req, res) {
  res.json({ user: publicUser(req.user) })
}

/**
 * PATCH /api/v1/me (signed in)
 * Saves the account's own details (for now its name, tidied) and returns { user } as /me does.
 */
export async function updateMe(req, res) {
  const { name } = req.valid.body
  const updatedAt = new Date()
  await mongoose.connection.db
    .collection('users')
    .updateOne({ _id: new mongoose.Types.ObjectId(req.user.id) }, { $set: { name, updatedAt } })
  res.json({ user: publicUser({ ...req.user, name, updatedAt }) })
}

/**
 * GET /api/v1/session (anyone)
 * Returns { user } like /me, or { user: null } for a visitor, so public pages can ask who is
 * signed in without an error for everyone who is not. Never cached, since it depends on the cookie.
 */
export function getSession(req, res) {
  res.set('Cache-Control', 'no-store')
  res.json({ user: req.user ? publicUser(req.user) : null })
}
