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
 * GET /api/v1/session (anyone)
 * Returns { user } like /me, or { user: null } for a visitor, so public pages can ask who is
 * signed in without an error for everyone who is not. Never cached, since it depends on the cookie.
 */
export function getSession(req, res) {
  res.set('Cache-Control', 'no-store')
  res.json({ user: req.user ? publicUser(req.user) : null })
}
