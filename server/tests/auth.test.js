// The sign-in trial: Better Auth checked against the MVP spec (docs/MVP_SPEC.md, 6.1 and T-01 to T-03).
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearOutbox, getOutbox } from '../src/services/mailer.js'
import { AUTH, browser, createAuthApp, lastEmailTo, linkIn, setCookie, setsCookie } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { totpCode } from './helpers/totp.js'

useTestDatabase()

const PASSWORD = 'woven threads 2027'
const SESSION_COOKIE = 'hirengo.session_token'

let app
let people = 0

beforeAll(() => {
  app = createAuthApp()
})

beforeEach(() => {
  clearOutbox()
})

const users = () => mongoose.connection.db.collection('users')
const newEmail = () => `person${++people}@test.example`

/** Signs up with valid details unless overridden. */
async function signUp(client, overrides = {}) {
  const body = {
    name: 'Asha Rao',
    email: newEmail(),
    password: PASSWORD,
    accountType: 'talent',
    ageConfirmed: true,
    acceptedTerms: true,
    callbackURL: '/onboarding',
    ...overrides,
  }
  const res = await client.post(`${AUTH}/sign-up/email`, body)
  return { res, body }
}

/** A confirmed account, signed in on `client` by following the email link. */
async function confirmedAccount(client, overrides) {
  const { body } = await signUp(client, overrides)
  const res = await client.get(linkIn(lastEmailTo(body.email)))
  expect(res.status).toBe(302)
  return body
}

describe('sign-up', () => {
  it('creates an unconfirmed talent account, with no session yet, and emails a link', async () => {
    const client = browser(app)
    const { res, body } = await signUp(client)

    expect(res.status).toBe(200)
    expect(setsCookie(res, SESSION_COOKIE)).toBe(false)

    const user = await users().findOne({ email: body.email })
    expect(user).toMatchObject({ accountType: 'talent', status: 'active', emailVerified: false })
    expect(user.ageConfirmedAt).toBeInstanceOf(Date)
    expect(user).not.toHaveProperty('password')

    const account = await mongoose.connection.db.collection('accounts').findOne({ userId: user._id })
    expect(account.providerId).toBe('credential')
    expect(account.password).not.toContain(PASSWORD)

    expect(lastEmailTo(body.email).subject).toBe('Confirm your email for HireNGO')
  })

  it('creates NGO accounts too', async () => {
    const { res, body } = await signUp(browser(app), { accountType: 'ngo' })
    expect(res.status).toBe(200)
    expect(await users().findOne({ email: body.email })).toMatchObject({ accountType: 'ngo' })
  })

  it.each([
    ['without the 18+ confirmation', { ageConfirmed: false }, 'ageConfirmed'],
    ['without an account type', { accountType: undefined }, 'accountType'],
    ['as staff', { accountType: 'staff' }, 'accountType'],
  ])('refuses a sign-up %s', async (_, overrides, field) => {
    const { res, body } = await signUp(browser(app), overrides)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(Object.keys(res.body.fields)).toEqual([field])
    expect(await users().findOne({ email: body.email })).toBeNull()
  })

  it('refuses a staff role sent by the client', async () => {
    const { res, body } = await signUp(browser(app), { staffRole: 'super' })
    expect(res.status).toBe(400)
    expect(await users().findOne({ email: body.email })).toBeNull()
  })

  it('ignores a status sent by the client and stores the default', async () => {
    const { res, body } = await signUp(browser(app), { status: 'suspended' })
    expect(res.status).toBe(200)
    expect(await users().findOne({ email: body.email })).toMatchObject({ status: 'active' })
  })

  it('refuses a password shorter than 10 characters', async () => {
    const { res } = await signUp(browser(app), { password: 'short1234' })
    expect(res.status).toBe(400)
  })

  it('answers a registered email exactly like a new one, and tells the owner instead (T-03)', async () => {
    const first = await signUp(browser(app))
    clearOutbox()
    const again = await signUp(browser(app), { email: first.body.email, name: 'Someone Else' })

    expect(again.res.status).toBe(first.res.status)
    expect(Object.keys(again.res.body).sort()).toEqual(Object.keys(first.res.body).sort())
    expect(await users().countDocuments({ email: first.body.email })).toBe(1)
    expect(getOutbox().map((email) => email.subject)).toEqual(['You already have a HireNGO account'])
  })

  it('keeps one account per email, even when two sign-ups arrive at once', async () => {
    await vi.waitFor(async () => {
      const indexes = await users().indexes()
      expect(indexes.some((index) => index.key.email === 1 && index.unique)).toBe(true)
    })

    const email = newEmail()
    await Promise.all([signUp(browser(app), { email }), signUp(browser(app), { email })])
    expect(await users().countDocuments({ email })).toBe(1)
  })
})

describe('email confirmation and sessions', () => {
  it('will not sign in before the email is confirmed, and sends a fresh link', async () => {
    const client = browser(app)
    const { body } = await signUp(client)
    clearOutbox()

    const res = await client.post(`${AUTH}/sign-in/email`, { email: body.email, password: PASSWORD })
    expect(res.status).toBe(403)
    expect(setsCookie(res, SESSION_COOKIE)).toBe(false)
    expect(lastEmailTo(body.email).subject).toBe('Confirm your email for HireNGO')
  })

  it('confirms the email from the link, signs the person in and goes on to onboarding', async () => {
    const client = browser(app)
    const { body } = await signUp(client)

    const res = await client.get(linkIn(lastEmailTo(body.email)))
    expect(res.status).toBe(302)
    expect(res.headers.location).toMatch(/\/onboarding$/)

    const session = setCookie(res, SESSION_COOKIE)
    expect(session).toMatch(/HttpOnly/i)
    expect(session).toMatch(/SameSite=Lax/i)

    const me = await client.get('/api/v1/me')
    expect(me.status).toBe(200)
    expect(me.body.user).toMatchObject({
      email: body.email,
      emailVerified: true,
      accountType: 'talent',
      staffRole: null,
      status: 'active',
      twoFactorEnabled: false,
    })
  })

  it('answers /me without a session with 401 UNAUTHENTICATED', async () => {
    const res = await request(app).get('/api/v1/me')
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ message: 'Please sign in to continue.', code: 'UNAUTHENTICATED' })
  })

  it('signs in and out with email and password', async () => {
    const { email } = await confirmedAccount(browser(app))
    const client = browser(app)

    const signIn = await client.post(`${AUTH}/sign-in/email`, { email, password: PASSWORD })
    expect(signIn.status).toBe(200)
    expect(setsCookie(signIn, SESSION_COOKIE)).toBe(true)
    expect((await client.get('/api/v1/me')).status).toBe(200)

    expect((await client.post(`${AUTH}/sign-out`, {})).status).toBe(200)
    expect((await client.get('/api/v1/me')).status).toBe(401)
  })

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { email } = await confirmedAccount(browser(app))
    const wrongPassword = await browser(app).post(`${AUTH}/sign-in/email`, { email, password: 'not the password' })
    const unknownEmail = await browser(app).post(`${AUTH}/sign-in/email`, {
      email: 'nobody@test.example',
      password: 'not the password',
    })

    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(wrongPassword.status)
    expect(unknownEmail.body).toEqual(wrongPassword.body)
  })
})

describe('password reset', () => {
  it('answers the same for unknown addresses and sends nothing', async () => {
    const res = await browser(app).post(`${AUTH}/request-password-reset`, {
      email: 'nobody@test.example',
      redirectTo: '/reset-password',
    })
    expect(res.status).toBe(200)
    expect(getOutbox()).toEqual([])
  })

  it('resets the password once and signs out every other session', async () => {
    const signedIn = browser(app)
    const { email } = await confirmedAccount(signedIn)

    const resetter = browser(app)
    await resetter.post(`${AUTH}/request-password-reset`, { email, redirectTo: '/reset-password' })
    const link = linkIn(lastEmailTo(email))
    const token = link.match(/reset-password\/([^?]+)/)[1]

    const newPassword = 'a brand new thread'
    const reset = await resetter.post(`${AUTH}/reset-password`, { token, newPassword })
    expect(reset.status).toBe(200)
    expect(lastEmailTo(email).subject).toBe('Your HireNGO password was changed')

    expect((await signedIn.get('/api/v1/me')).status).toBe(401)
    expect((await browser(app).post(`${AUTH}/sign-in/email`, { email, password: PASSWORD })).status).toBe(401)
    expect((await browser(app).post(`${AUTH}/sign-in/email`, { email, password: newPassword })).status).toBe(200)

    const reuse = await resetter.post(`${AUTH}/reset-password`, { token, newPassword: 'yet another thread' })
    expect(reuse.status).toBe(400)
  })
})

describe('two-factor sign-in (for staff)', () => {
  it('turns on with an authenticator app and then asks for a code at every sign-in', async () => {
    const owner = browser(app)
    const { email } = await confirmedAccount(owner)

    const enable = await owner.post(`${AUTH}/two-factor/enable`, { password: PASSWORD })
    expect(enable.status).toBe(200)
    expect(enable.body.totpURI).toMatch(/^otpauth:\/\/totp\/HireNGO/)
    expect(enable.body.backupCodes.length).toBeGreaterThan(0)

    const confirm = await owner.post(`${AUTH}/two-factor/verify-totp`, { code: totpCode(enable.body.totpURI) })
    expect(confirm.status).toBe(200)
    expect((await owner.get('/api/v1/me')).body.user.twoFactorEnabled).toBe(true)

    const client = browser(app)
    const signIn = await client.post(`${AUTH}/sign-in/email`, { email, password: PASSWORD })
    expect(signIn.status).toBe(200)
    expect(signIn.body.twoFactorRedirect).toBe(true)
    expect(setsCookie(signIn, SESSION_COOKIE)).toBe(false)
    expect((await client.get('/api/v1/me')).status).toBe(401)

    const wrong = await client.post(`${AUTH}/two-factor/verify-totp`, { code: '000000' })
    expect(wrong.status).toBeGreaterThanOrEqual(400)

    const code = totpCode(enable.body.totpURI)
    const verify = await client.post(`${AUTH}/two-factor/verify-totp`, { code })
    expect(verify.status).toBe(200)
    expect((await client.get('/api/v1/me')).status).toBe(200)
  })
})

describe('protection against other sites', () => {
  it('refuses requests from an origin that is not the app', async () => {
    const { email } = await confirmedAccount(browser(app))
    const res = await request(app)
      .post(`${AUTH}/sign-in/email`)
      .set('Origin', 'https://evil.example')
      .send({ email, password: PASSWORD })
    expect(res.status).toBe(403)
  })

  it('refuses to send people to another site after confirming', async () => {
    const { res } = await signUp(browser(app), { callbackURL: 'https://evil.example/welcome' })
    expect(res.status).toBe(403)
  })
})

describe('account changes', () => {
  it('lets people change their name but not their account type or staff role', async () => {
    const client = browser(app)
    await confirmedAccount(client)

    expect((await client.post(`${AUTH}/update-user`, { name: 'Asha R.' })).status).toBe(200)
    expect((await client.post(`${AUTH}/update-user`, { accountType: 'ngo' })).status).toBe(400)
    expect((await client.post(`${AUTH}/update-user`, { staffRole: 'super' })).status).toBe(400)

    const me = await client.get('/api/v1/me')
    expect(me.body.user).toMatchObject({ name: 'Asha R.', accountType: 'talent', staffRole: null })
  })
})
