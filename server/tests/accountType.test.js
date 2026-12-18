// Choosing the account type after signing up with Google, and whether Google sign-in is offered.
import mongoose from 'mongoose'
import request from 'supertest'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { LEGAL_VERSIONS } from '../src/constants/legal.js'
import { AUTH, confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

const CHOICE = { accountType: 'ngo', ageConfirmed: true, acceptedTerms: true }

let app

beforeAll(() => {
  app = createAuthApp()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

const users = () => mongoose.connection.db.collection('users')

/**
 * A signed-in account as Google sign-up leaves it: a confirmed email, and no account type,
 * 18+ confirmation or consents yet.
 */
async function googleAccount() {
  const account = await confirmedAccount(app)
  await users().updateOne({ _id: account.user._id }, { $unset: { accountType: '', ageConfirmedAt: '', consents: '' } })
  return account
}

describe('POST /api/v1/me/account-type', () => {
  it('asks a visitor to sign in', async () => {
    const res = await request(app).post('/api/v1/me/account-type').set('Origin', 'http://localhost:5173').send(CHOICE)
    expect(res.status).toBe(401)
  })

  it('sets the type with the 18+ confirmation and the consents, once', async () => {
    const { client, user } = await googleAccount()
    expect((await client.get('/api/v1/me')).body.user.accountType).toBeNull()

    const res = await client.post('/api/v1/me/account-type', CHOICE)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ accountType: 'ngo' })

    const stored = await users().findOne({ _id: user._id })
    expect(stored.accountType).toBe('ngo')
    expect(stored.ageConfirmedAt).toBeInstanceOf(Date)
    expect(stored.consents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'terms', version: LEGAL_VERSIONS.terms }),
        expect.objectContaining({ kind: 'privacy', version: LEGAL_VERSIONS.privacy }),
      ]),
    )
    // The session sees the new type at once, so the NGO routes open.
    expect((await client.get('/api/v1/me')).body.user.accountType).toBe('ngo')
    expect((await client.get('/api/v1/me/organization')).status).toBe(200)

    const again = await client.post('/api/v1/me/account-type', { ...CHOICE, accountType: 'talent' })
    expect(again.status).toBe(409)
    expect(again.body.code).toBe('ACCOUNT_TYPE_SET')
    expect((await users().findOne({ _id: user._id })).accountType).toBe('ngo')
  })

  it('refuses an account that chose its type at sign-up', async () => {
    const { client } = await confirmedAccount(app, { accountType: 'talent' })
    const res = await client.post('/api/v1/me/account-type', CHOICE)
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('ACCOUNT_TYPE_SET')
  })

  it('needs a type, the 18+ confirmation and the terms, as sign-up does', async () => {
    const { client, user } = await googleAccount()
    const res = await client.post('/api/v1/me/account-type', { accountType: 'staff', ageConfirmed: false })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields).toEqual({
      accountType: 'Choose whether you are looking for work or represent an NGO.',
      ageConfirmed: 'Confirm that you are 18 or older.',
      acceptedTerms: 'Accept the Terms of Service and Privacy Policy to continue.',
    })
    expect((await client.post('/api/v1/me/account-type', { ...CHOICE, staffRole: 'super' })).status).toBe(400)
    expect((await users().findOne({ _id: user._id })).accountType).toBeUndefined()
  })

  it('cannot be skipped through Better Auth’s own update-user', async () => {
    const { client, user } = await googleAccount()
    const res = await client.post(`${AUTH}/update-user`, { accountType: 'ngo' })
    expect(res.status).toBe(400)
    expect((await users().findOne({ _id: user._id })).accountType).toBeUndefined()
    // Other changes still work.
    expect((await client.post(`${AUTH}/update-user`, { name: 'Asha R.' })).status).toBe(200)
  })
})

describe('GET /api/v1/sign-in-options', () => {
  it('offers Google only when it is set up', async () => {
    expect((await request(app).get('/api/v1/sign-in-options')).body).toEqual({ google: false })

    vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client-id.apps.googleusercontent.com')
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'test-client-secret')
    const withGoogle = createAuthApp()
    const res = await request(withGoogle).get('/api/v1/sign-in-options')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ google: true })
  })

  it('starts Google sign-in with the callbacks the app sends', async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client-id.apps.googleusercontent.com')
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'test-client-secret')
    const withGoogle = createAuthApp()
    const res = await request(withGoogle)
      .post(`${AUTH}/sign-in/social`)
      .set('Origin', 'http://localhost:5173')
      .send({ provider: 'google', callbackURL: '/welcome', newUserCallbackURL: '/welcome?as=ngo', errorCallbackURL: '/login' })
    expect(res.status).toBe(200)
    const url = new URL(res.body.url)
    expect(url.hostname).toBe('accounts.google.com')
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:5173/api/v1/auth/callback/google')
  })
})
