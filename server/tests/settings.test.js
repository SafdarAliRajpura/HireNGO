// Account settings: the name, the devices an account is signed in on, signing out one of them or
// every one, and changing the password with its email (docs/MVP_SPEC.md, 6.1, 8.2 and 9).
import mongoose from 'mongoose'
import { beforeAll, describe, expect, it } from 'vitest'
import { getOutbox } from '../src/services/mailer.js'
import { describeDevice } from '../src/utils/userAgent.js'
import { APP_ORIGIN, AUTH, browser, confirmedAccount, createAuthApp, lastEmailTo, setCookie } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

// The password confirmedAccount() signs up with.
const PASSWORD = 'woven threads 2027'
const NEW_PASSWORD = 'a fresh spool of thread'

const UA = {
  chromeWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  edgeWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  safariIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  chromeIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  safariMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  chromeAndroid:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  samsungAndroid:
    'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
  firefoxLinux: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  operaWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/116.0.0.0',
  chromebook:
    'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
}

let app

beforeAll(() => {
  app = createAuthApp()
})

const sessions = () => mongoose.connection.db.collection('sessions')
const accounts = () => mongoose.connection.db.collection('accounts')

/** Signs the account in from another device: a new browser, with its own cookies and User-Agent. */
async function signInElsewhere(email, userAgent, password = PASSWORD) {
  const device = browser(app)
  const res = await device.agent
    .post(`${AUTH}/sign-in/email`)
    .set('Origin', APP_ORIGIN)
    .set('User-Agent', userAgent)
    .send({ email, password })
  if (res.status !== 200) throw new Error(`Sign-in failed: ${res.status} ${JSON.stringify(res.body)}`)
  return device
}

/** The ids of the account's devices, from GET /me/security: { current, others }. */
async function deviceIds(client) {
  const res = await client.get('/api/v1/me/security')
  expect(res.status).toBe(200)
  return {
    current: res.body.sessions.find((session) => session.current).id,
    others: res.body.sessions.filter((session) => !session.current).map((session) => session.id),
  }
}

const passwordEmails = (email) =>
  getOutbox().filter((item) => item.to === email && item.subject === 'Your HireNGO password was changed')

describe('naming devices', () => {
  it.each([
    ['chromeWindows', 'Chrome', 'Windows'],
    ['edgeWindows', 'Edge', 'Windows'],
    ['operaWindows', 'Opera', 'Windows'],
    ['safariIphone', 'Safari', 'iPhone'],
    ['chromeIphone', 'Chrome', 'iPhone'],
    ['safariMac', 'Safari', 'macOS'],
    ['chromeAndroid', 'Chrome', 'Android'],
    ['samsungAndroid', 'Samsung Internet', 'Android'],
    ['firefoxLinux', 'Firefox', 'Linux'],
    ['chromebook', 'Chrome', 'ChromeOS'],
  ])('names %s', (key, browserName, os) => {
    expect(describeDevice(UA[key])).toEqual({ browser: browserName, os })
  })

  it('leaves out what it does not recognise', () => {
    expect(describeDevice('curl/8.6.0')).toEqual({ browser: null, os: null })
    expect(describeDevice(undefined)).toEqual({ browser: null, os: null })
    expect(describeDevice('')).toEqual({ browser: null, os: null })
  })
})

describe('PATCH /api/v1/me', () => {
  it('saves a tidied name, which the session then shows', async () => {
    const { client } = await confirmedAccount(app)

    const res = await client.patch('/api/v1/me', { name: '  Asha   R.  Rao ' })
    expect(res.status).toBe(200)
    expect(res.body.user).toMatchObject({ name: 'Asha R. Rao', accountType: 'talent' })
    expect(res.body.user).not.toHaveProperty('consents')

    expect((await client.get('/api/v1/me')).body.user.name).toBe('Asha R. Rao')
    expect((await client.get('/api/v1/session')).body.user.name).toBe('Asha R. Rao')
  })

  it('works for every kind of account', async () => {
    const { client } = await confirmedAccount(app, { accountType: 'ngo' })
    const res = await client.patch('/api/v1/me', { name: 'Meera Iyer' })
    expect(res.status).toBe(200)
    expect(res.body.user).toMatchObject({ name: 'Meera Iyer', accountType: 'ngo' })
  })

  it('needs a name of 80 characters or fewer', async () => {
    const { client } = await confirmedAccount(app)

    const blank = await client.patch('/api/v1/me', { name: '   ' })
    expect(blank.status).toBe(400)
    expect(blank.body).toMatchObject({ code: 'VALIDATION_FAILED', fields: { name: 'Enter your name.' } })

    const long = await client.patch('/api/v1/me', { name: 'a'.repeat(81) })
    expect(long.status).toBe(400)
    expect(long.body.fields.name).toBe('Keep the name to 80 characters.')

    const missing = await client.patch('/api/v1/me', {})
    expect(missing.status).toBe(400)
    expect(missing.body.fields).toHaveProperty('name')

    expect((await client.patch('/api/v1/me', { name: 'a'.repeat(80) })).status).toBe(200)
  })

  it('changes nothing else, such as the email or the account type', async () => {
    const { client, user } = await confirmedAccount(app)

    for (const body of [
      { name: 'Asha', email: 'someone-else@test.example' },
      { name: 'Asha', accountType: 'staff' },
      { name: 'Asha', staffRole: 'super' },
    ]) {
      const res = await client.patch('/api/v1/me', body)
      expect(res.status).toBe(400)
      expect(res.body.code).toBe('VALIDATION_FAILED')
    }
    const saved = await mongoose.connection.db.collection('users').findOne({ _id: user._id })
    expect(saved).toMatchObject({ name: 'Asha Rao', email: user.email, accountType: 'talent' })
  })

  it('needs someone signed in', async () => {
    expect((await browser(app).patch('/api/v1/me', { name: 'Nobody' })).status).toBe(401)
  })
})

describe('GET /api/v1/me/security', () => {
  it('lists the devices signed in, this one first, without their tokens', async () => {
    const { client, user } = await confirmedAccount(app)
    await signInElsewhere(user.email, UA.safariIphone)
    await signInElsewhere(user.email, UA.chromeWindows)

    const res = await client.get('/api/v1/me/security')
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body).toMatchObject({ password: true, google: false })

    const listed = res.body.sessions
    expect(listed).toHaveLength(3)
    expect(listed[0].current).toBe(true)
    expect(listed.filter((session) => session.current)).toHaveLength(1)
    expect(listed.slice(1).map(({ browser: name, os }) => `${name} on ${os}`).sort()).toEqual([
      'Chrome on Windows',
      'Safari on iPhone',
    ])
    for (const session of listed) {
      expect(Object.keys(session).sort()).toEqual(['browser', 'current', 'id', 'lastActiveAt', 'os', 'signedInAt'])
    }
    expect(JSON.stringify(res.body)).not.toMatch(/token/i)
  })

  it('leaves out other accounts and sessions that have expired', async () => {
    const { client, user } = await confirmedAccount(app)
    const stranger = await confirmedAccount(app)
    await signInElsewhere(stranger.user.email, UA.firefoxLinux)
    await signInElsewhere(user.email, UA.safariMac)

    const { others } = await deviceIds(client)
    expect(others).toHaveLength(1)

    await sessions().updateOne({ _id: new mongoose.Types.ObjectId(others[0]) }, { $set: { expiresAt: new Date(Date.now() - 1000) } })
    expect((await deviceIds(client)).others).toEqual([])
  })

  it('tells an account made with Google that it has no password yet', async () => {
    const { client, user } = await confirmedAccount(app)
    // As Google sign-up leaves it: a Google account and no password.
    await accounts().deleteMany({ userId: user._id })
    await accounts().insertOne({
      userId: user._id,
      providerId: 'google',
      accountId: 'google-123',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const res = await client.get('/api/v1/me/security')
    expect(res.body).toMatchObject({ password: false, google: true })

    const change = await client.post(`${AUTH}/change-password`, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD })
    expect(change.status).toBe(400)
    expect(change.body.code).toBe('CREDENTIAL_ACCOUNT_NOT_FOUND')
  })

  it('needs someone signed in', async () => {
    expect((await browser(app).get('/api/v1/me/security')).status).toBe(401)
  })
})

describe('DELETE /api/v1/me/sessions/:sessionId', () => {
  it('signs out another device and lists the ones left', async () => {
    const { client, user } = await confirmedAccount(app)
    const phone = await signInElsewhere(user.email, UA.chromeAndroid)
    const laptop = await signInElsewhere(user.email, UA.safariMac)

    const phoneId = (await deviceIds(phone)).current
    const res = await client.delete(`/api/v1/me/sessions/${phoneId}`)
    expect(res.status).toBe(200)
    expect(res.body.sessions).toHaveLength(2)
    expect(res.body.sessions.map((session) => session.id)).not.toContain(phoneId)

    expect((await phone.get('/api/v1/me')).status).toBe(401)
    expect((await laptop.get('/api/v1/me')).status).toBe(200)
    expect((await client.get('/api/v1/me')).status).toBe(200)

    const again = await client.delete(`/api/v1/me/sessions/${phoneId}`)
    expect(again.status).toBe(404)
    expect(again.body.code).toBe('SESSION_NOT_FOUND')
  })

  it('sends the device in use to Sign out instead', async () => {
    const { client } = await confirmedAccount(app)
    const { current } = await deviceIds(client)

    const res = await client.delete(`/api/v1/me/sessions/${current}`)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('CURRENT_SESSION')
    expect((await client.get('/api/v1/me')).status).toBe(200)
  })

  it('cannot touch another account’s devices', async () => {
    const { client } = await confirmedAccount(app)
    const stranger = await confirmedAccount(app)
    const strangerId = (await deviceIds(stranger.client)).current

    for (const id of [strangerId, 'not-an-id', '000000000000000000000000']) {
      const res = await client.delete(`/api/v1/me/sessions/${id}`)
      expect(res.status).toBe(404)
      expect(res.body.code).toBe('SESSION_NOT_FOUND')
    }
    expect((await stranger.client.get('/api/v1/me')).status).toBe(200)
  })

  it('needs someone signed in', async () => {
    expect((await browser(app).delete('/api/v1/me/sessions/000000000000000000000000')).status).toBe(401)
  })
})

describe('signing out everywhere', () => {
  it('ends every session of the account, this one too, and no other account’s', async () => {
    const { client, user } = await confirmedAccount(app)
    const phone = await signInElsewhere(user.email, UA.safariIphone)
    const stranger = await confirmedAccount(app)

    const res = await client.post(`${AUTH}/revoke-sessions`, {})
    expect(res.status).toBe(200)
    expect(setCookie(res, 'hirengo.session_token')).toMatch(/Max-Age=0/i)

    expect((await client.get('/api/v1/me')).status).toBe(401)
    expect((await phone.get('/api/v1/me')).status).toBe(401)
    expect((await stranger.client.get('/api/v1/me')).status).toBe(200)
    expect(await sessions().countDocuments({ userId: user._id })).toBe(0)
  })
})

describe('changing the password', () => {
  it('checks the current password and sends no email when it is wrong', async () => {
    const { client, user } = await confirmedAccount(app)

    const res = await client.post(`${AUTH}/change-password`, { currentPassword: 'not my password', newPassword: NEW_PASSWORD })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('INVALID_PASSWORD')
    expect(passwordEmails(user.email)).toEqual([])

    const short = await client.post(`${AUTH}/change-password`, { currentPassword: PASSWORD, newPassword: 'too short' })
    expect(short.status).toBe(400)
    expect(short.body.code).toBe('PASSWORD_TOO_SHORT')
  })

  it('can sign out the other devices, keeps this one signed in and emails the person', async () => {
    const { client, user } = await confirmedAccount(app)
    const phone = await signInElsewhere(user.email, UA.safariIphone)

    const res = await client.post(`${AUTH}/change-password`, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
      revokeOtherSessions: true,
    })
    expect(res.status).toBe(200)

    expect((await client.get('/api/v1/me')).status).toBe(200)
    expect((await phone.get('/api/v1/me')).status).toBe(401)
    expect((await deviceIds(client)).others).toEqual([])

    const signIn = (password) => browser(app).post(`${AUTH}/sign-in/email`, { email: user.email, password })
    expect((await signIn(PASSWORD)).status).toBe(401)
    expect((await signIn(NEW_PASSWORD)).status).toBe(200)

    expect(passwordEmails(user.email)).toHaveLength(1)
    const email = lastEmailTo(user.email)
    expect(email.text).toContain('Hi Asha Rao,')
    expect(email.text).toContain('/forgot-password')
    expect(email.text).not.toContain(NEW_PASSWORD)
  })

  it('can leave the other devices signed in', async () => {
    const { client, user } = await confirmedAccount(app)
    const phone = await signInElsewhere(user.email, UA.chromeAndroid)

    const res = await client.post(`${AUTH}/change-password`, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
      revokeOtherSessions: false,
    })
    expect(res.status).toBe(200)
    expect((await phone.get('/api/v1/me')).status).toBe(200)
    expect(passwordEmails(user.email)).toHaveLength(1)
  })
})
