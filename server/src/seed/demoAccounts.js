// The demo accounts (docs/MVP_SPEC.md, 11) that can log in to each signed-in area. Every address
// uses the .example domain, which cannot receive mail. Their password is DEMO_PASSWORD from
// server/.env; it is never committed or printed.
import { hashPassword } from 'better-auth/crypto'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../constants/accounts.js'

export const demoAccounts = [
  { email: 'talent@hirengo.example', name: 'Asha Rao', accountType: 'talent' },
  { email: 'ngo-owner@hirengo.example', name: 'Meera Iyer', accountType: 'ngo' },
  { email: 'moderator@hirengo.example', name: 'Kabir Shah', accountType: 'staff', staffRole: 'moderator' },
]

/** Why a DEMO_PASSWORD cannot be used, or null when it is fine. */
export function demoPasswordProblem(password) {
  if (!password) return 'DEMO_PASSWORD is not set in server/.env.'
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    return `DEMO_PASSWORD must be ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters long.`
  }
  return null
}

/**
 * Creates the demo accounts through Better Auth's own storage, already confirmed, with
 * `password`. A demo account that exists already is deleted first, with its sessions and
 * sign-in details, so seeding twice leaves one of each. Returns the addresses created.
 */
export async function loadDemoAccounts(auth, password) {
  const problem = demoPasswordProblem(password)
  if (problem) throw new Error(problem)

  const { internalAdapter } = await auth.$context
  // Better Auth's own password hash, called directly: the breached-password check wraps the
  // auth's hash function and works only inside a sign-in request, and a seed runs outside one.
  const hash = await hashPassword(password)

  for (const account of demoAccounts) {
    const existing = await internalAdapter.findUserByEmail(account.email)
    if (existing) await internalAdapter.deleteUser(existing.user.id)

    const user = await internalAdapter.createUser({
      ...account,
      emailVerified: true,
      status: 'active',
      ageConfirmedAt: new Date(),
    })
    await internalAdapter.linkAccount({ userId: user.id, providerId: 'credential', accountId: user.id, password: hash })
  }
  return demoAccounts.map((account) => account.email)
}
