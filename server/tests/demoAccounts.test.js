// The demo accounts from `npm run seed` (docs/MVP_SPEC.md, 11): one per signed-in area.
import mongoose from 'mongoose'
import { beforeAll, describe, expect, it } from 'vitest'
import { createAuth } from '../src/auth/auth.js'
import { createApp } from '../src/app.js'
import { demoAccounts, demoPasswordProblem, loadDemoAccounts } from '../src/seed/demoAccounts.js'
import { AUTH, browser } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

const PASSWORD = 'demo threads 2027'

let auth
let app

beforeAll(() => {
  auth = createAuth({ db: mongoose.connection.db, client: mongoose.connection.getClient() })
  app = createApp({ auth })
})

const users = () => mongoose.connection.db.collection('users')

describe('demo accounts', () => {
  it('refuses a missing or short DEMO_PASSWORD', async () => {
    expect(demoPasswordProblem(undefined)).toMatch(/not set/)
    expect(demoPasswordProblem('short')).toMatch(/10 to 128/)
    await expect(loadDemoAccounts(auth, 'short')).rejects.toThrow(/10 to 128/)
    expect(await users().countDocuments()).toBe(0)
  })

  it('creates confirmed accounts that log in to their own areas', async () => {
    await loadDemoAccounts(auth, PASSWORD)

    for (const account of demoAccounts) {
      const client = browser(app)
      const signIn = await client.post(`${AUTH}/sign-in/email`, { email: account.email, password: PASSWORD })
      expect(signIn.status, account.email).toBe(200)

      const { body } = await client.get('/api/v1/me')
      expect(body.user).toMatchObject({
        email: account.email,
        name: account.name,
        emailVerified: true,
        accountType: account.accountType,
        staffRole: account.staffRole ?? null,
        status: 'active',
      })
    }
  })

  it('replaces the accounts when seeded again, and signs out their old sessions', async () => {
    await loadDemoAccounts(auth, PASSWORD)
    const client = browser(app)
    await client.post(`${AUTH}/sign-in/email`, { email: demoAccounts[0].email, password: PASSWORD })
    expect((await client.get('/api/v1/me')).status).toBe(200)

    await loadDemoAccounts(auth, PASSWORD)

    expect(await users().countDocuments({ email: { $in: demoAccounts.map((account) => account.email) } })).toBe(
      demoAccounts.length,
    )
    expect((await client.get('/api/v1/me')).status).toBe(401)
    const again = await browser(app).post(`${AUTH}/sign-in/email`, { email: demoAccounts[0].email, password: PASSWORD })
    expect(again.status).toBe(200)
  })

  it('seeds with the breached-password check on, as npm run seed does outside tests', async () => {
    const checked = createAuth({
      db: mongoose.connection.db,
      client: mongoose.connection.getClient(),
      checkBreachedPasswords: true,
    })
    await loadDemoAccounts(checked, PASSWORD)

    const signIn = await browser(createApp({ auth: checked })).post(`${AUTH}/sign-in/email`, {
      email: demoAccounts[0].email,
      password: PASSWORD,
    })
    expect(signIn.status).toBe(200)
  })
})
