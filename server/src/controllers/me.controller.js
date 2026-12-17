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

/**
 * GET /api/v1/me (signed in)
 * Returns { user } with the account's public fields.
 */
export function getMe(req, res) {
  const user = Object.fromEntries(PUBLIC_FIELDS.map((field) => [field, req.user[field] ?? null]))
  res.json({ user })
}
