// GET /api/v1/session: who is signed in, asked by public pages, so visitors get an answer, not an error.
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { AUTH, browser, createAuthApp, lastEmailTo, linkIn } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

let app

beforeAll(() => {
  app = createAuthApp()
})

/** A confirmed talent account, signed in on the returned client. */
async function signedInClient(email) {
  const client = browser(app)
  await client.post(`${AUTH}/sign-up/email`, {
    name: 'Asha Rao',
    email,
    password: 'woven threads 2027',
    accountType: 'talent',
    ageConfirmed: true,
    acceptedTerms: true,
  })
  expect((await client.get(linkIn(lastEmailTo(email)))).status).toBe(302)
  return client
}

describe('GET /api/v1/session', () => {
  it('answers a visitor with no user, not an error, and is never cached', async () => {
    const res = await request(app).get('/api/v1/session')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ user: null })
    expect(res.headers['cache-control']).toBe('no-store')
  })

  it('gives a signed-in person the same fields as /me', async () => {
    const client = await signedInClient('session-one@test.example')

    const session = await client.get('/api/v1/session')
    const me = await client.get('/api/v1/me')

    expect(session.status).toBe(200)
    expect(session.body.user).toMatchObject({ email: 'session-one@test.example', accountType: 'talent' })
    expect(session.body).toEqual(me.body)
  })

  it('answers a suspended account with 403 ACCOUNT_SUSPENDED, like /me', async () => {
    const email = 'session-two@test.example'
    const client = await signedInClient(email)
    await mongoose.connection.db.collection('users').updateOne({ email }, { $set: { status: 'suspended' } })

    const res = await client.get('/api/v1/session')

    expect(res.status).toBe(403)
    expect(res.body.code).toBe('ACCOUNT_SUSPENDED')
  })

  it('answers with no user again after signing out', async () => {
    const client = await signedInClient('session-three@test.example')
    await client.post(`${AUTH}/sign-out`, {})

    expect((await client.get('/api/v1/session')).body).toEqual({ user: null })
  })
})
