// Limits on signing in (docs/MVP_SPEC.md, 6.1): five wrong passwords for an email address within
// 15 minutes make it wait 15 minutes, and a staff session ends 12 hours after sign-in.
import mongoose from 'mongoose'
import { beforeAll, describe, expect, it } from 'vitest'
import { lockedMinutes, recordFailure } from '../src/services/signInLock.js'
import { AUTH, browser, confirmedAccount, createAuthApp, lastEmailTo, linkIn } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

// The password confirmedAccount() signs up with.
const PASSWORD = 'woven threads 2027'
const WRONG = 'not the right thread'
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

let app

beforeAll(() => {
  app = createAuthApp()
})

const users = () => mongoose.connection.db.collection('users')
const sessions = () => mongoose.connection.db.collection('sessions')
const failures = () => mongoose.connection.db.collection('signInFailures')

const signIn = (email, password, client = browser(app)) => client.post(`${AUTH}/sign-in/email`, { email, password })

/** Signs in with the wrong password n times, each expecting the usual 401. */
async function failTimes(email, n) {
  for (let i = 0; i < n; i += 1) {
    const res = await signIn(email, WRONG)
    expect(res.status).toBe(401)
    expect(res.body.code).toBe('INVALID_EMAIL_OR_PASSWORD')
  }
}

describe('failed sign-ins', () => {
  it('locks the address on the fifth wrong password, even with the right one after', async () => {
    const { user } = await confirmedAccount(app)
    await failTimes(user.email, 4)
    expect((await signIn(user.email, WRONG)).status).toBe(401)

    const locked = await signIn(user.email, PASSWORD)
    expect(locked.status).toBe(429)
    expect(locked.body).toMatchObject({ code: 'SIGN_IN_LOCKED', minutes: 15 })
    expect(locked.body.message).toBe(
      'Too many wrong passwords for this email address. Try again in 15 minutes, or choose a new password.',
    )
    expect(locked.headers['set-cookie'] ?? []).toEqual([])
  })

  it('locks an address that has no account in the same way, so it shows nothing', async () => {
    const email = `nobody-${Date.now()}@test.example`
    await failTimes(email, 5)
    const res = await signIn(email, WRONG)
    expect(res.status).toBe(429)
    expect(res.body.code).toBe('SIGN_IN_LOCKED')
  })

  it('treats the address in any case as the same', async () => {
    const { user } = await confirmedAccount(app)
    await failTimes(user.email.toUpperCase(), 3)
    const [local, domain] = user.email.split('@')
    await failTimes(`${local}@${domain.toUpperCase()}`, 2)
    expect((await signIn(user.email, PASSWORD)).status).toBe(429)
  })

  it('forgets the wrong passwords after a sign-in that works', async () => {
    const { user } = await confirmedAccount(app)
    await failTimes(user.email, 4)
    expect((await signIn(user.email, PASSWORD)).status).toBe(200)
    expect(await failures().countDocuments({ email: user.email })).toBe(0)

    await failTimes(user.email, 4)
    expect((await signIn(user.email, PASSWORD)).status).toBe(200)
  })

  it('counts only wrong passwords from the last 15 minutes', async () => {
    const { user } = await confirmedAccount(app)
    const now = Date.now()
    for (const minutesAgo of [20, 18, 16, 3]) await recordFailure(user.email, new Date(now - minutesAgo * MINUTE))
    await failTimes(user.email, 1)
    // Two within the window so far, so three more lock it.
    await failTimes(user.email, 2)
    expect(await lockedMinutes(user.email)).toBe(0)
    await failTimes(user.email, 1)
    expect(await lockedMinutes(user.email)).toBe(15)
  })

  it('lets the address try again once the 15 minutes are up', async () => {
    const { user } = await confirmedAccount(app)
    await failTimes(user.email, 5)
    expect((await signIn(user.email, PASSWORD)).status).toBe(429)

    await failures().updateOne({ email: user.email }, { $set: { lockedUntil: new Date(Date.now() - 1000) } })
    expect((await signIn(user.email, PASSWORD)).status).toBe(200)
  })

  it('rounds the wait up to whole minutes', async () => {
    const email = `waiting-${Date.now()}@test.example`
    await failTimes(email, 5)
    await failures().updateOne({ email }, { $set: { lockedUntil: new Date(Date.now() + 61 * 1000) } })
    const res = await signIn(email, PASSWORD)
    expect(res.body).toMatchObject({ code: 'SIGN_IN_LOCKED', minutes: 2 })
    expect(res.body.message).toContain('Try again in 2 minutes')

    await failures().updateOne({ email }, { $set: { lockedUntil: new Date(Date.now() + 30 * 1000) } })
    expect((await signIn(email, PASSWORD)).body.message).toContain('Try again in 1 minute,')
  })

  it('lifts the lock when the password is reset', async () => {
    const { user } = await confirmedAccount(app)
    await failTimes(user.email, 5)

    const resetter = browser(app)
    await resetter.post(`${AUTH}/request-password-reset`, { email: user.email, redirectTo: '/reset-password' })
    const token = linkIn(lastEmailTo(user.email)).match(/reset-password\/([^?]+)/)[1]
    const newPassword = 'a brand new thread'
    expect((await resetter.post(`${AUTH}/reset-password`, { token, newPassword })).status).toBe(200)

    expect((await signIn(user.email, newPassword)).status).toBe(200)
  })

  it('sets the record to be removed once its failures and lock have run out', async () => {
    const email = `tidy-${Date.now()}@test.example`
    await failTimes(email, 1)
    const one = await failures().findOne({ email })
    expect(one.expiresAt.getTime() - one.failures[0].getTime()).toBe(15 * MINUTE)

    await failTimes(email, 4)
    const locked = await failures().findOne({ email })
    expect(locked.failures).toEqual([])
    expect(locked.expiresAt).toEqual(locked.lockedUntil)
    const indexes = await failures().indexes()
    expect(indexes.find((index) => index.key.expiresAt === 1)?.expireAfterSeconds).toBe(0)
  })
})

describe('session length', () => {
  /** A staff account (moderator), signed in afresh so its session is a staff one. */
  async function staffSignIn() {
    const { user } = await confirmedAccount(app, { name: 'Kabir Shah' })
    await users().updateOne({ _id: user._id }, { $set: { accountType: 'staff', staffRole: 'moderator' } })
    const client = browser(app)
    expect((await signIn(user.email, PASSWORD, client)).status).toBe(200)
    const session = await sessions().find({ userId: user._id }).sort({ createdAt: -1 }).next()
    return { client, user, session }
  }

  it('gives talent and NGO members 30 days', async () => {
    const { user } = await confirmedAccount(app)
    expect((await signIn(user.email, PASSWORD)).status).toBe(200)
    const session = await sessions().find({ userId: user._id }).sort({ createdAt: -1 }).next()
    expect(session.expiresAt.getTime() - session.createdAt.getTime()).toBeGreaterThan(29 * DAY)
  })

  it('gives staff 12 hours from sign-in', async () => {
    const { session } = await staffSignIn()
    const length = session.expiresAt.getTime() - session.createdAt.getTime()
    expect(length).toBeGreaterThan(12 * HOUR - MINUTE)
    expect(length).toBeLessThanOrEqual(12 * HOUR)
  })

  it('does not stretch a staff session as it is used', async () => {
    const { client, session } = await staffSignIn()
    // Signed in 11 hours ago: an hour left.
    const createdAt = new Date(Date.now() - 11 * HOUR)
    const expiresAt = new Date(createdAt.getTime() + 12 * HOUR)
    await sessions().updateOne({ _id: session._id }, { $set: { createdAt, expiresAt } })

    expect((await client.get('/api/v1/me')).status).toBe(200)
    const after = await sessions().findOne({ _id: session._id })
    expect(after.expiresAt).toEqual(expiresAt)
  })

  it('signs staff out once the 12 hours are up', async () => {
    const { client, session } = await staffSignIn()
    const createdAt = new Date(Date.now() - 12 * HOUR - MINUTE)
    await sessions().updateOne(
      { _id: session._id },
      { $set: { createdAt, expiresAt: new Date(createdAt.getTime() + 12 * HOUR) } },
    )
    expect((await client.get('/api/v1/me')).status).toBe(401)
  })

  it('still renews a talent session as it is used', async () => {
    const { client, user } = await confirmedAccount(app)
    const session = await sessions().find({ userId: user._id }).sort({ createdAt: -1 }).next()
    // Signed in 3 days ago, so the session is due to be renewed.
    const createdAt = new Date(Date.now() - 3 * DAY)
    await sessions().updateOne(
      { _id: session._id },
      { $set: { createdAt, expiresAt: new Date(createdAt.getTime() + 30 * DAY) } },
    )
    expect((await client.get('/api/v1/me')).status).toBe(200)
    const after = await sessions().findOne({ _id: session._id })
    expect(after.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * DAY)
  })
})
