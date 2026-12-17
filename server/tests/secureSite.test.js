// The hosted demo runs on HTTPS behind Render's proxy. There the session cookie must be Secure,
// and the sign-in service must see each visitor's own address for its rate limits.
import mongoose from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { createAuth } from '../src/auth/auth.js'
import { loadDemoAccounts } from '../src/seed/demoAccounts.js'
import { AUTH } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

const SITE = 'https://hirengo.example'
const PASSWORD = 'demo threads 2027'

let app

beforeAll(async () => {
  vi.stubEnv('CLIENT_URL', SITE)
  vi.stubEnv('TRUST_PROXY', '1')
  const auth = createAuth({ db: mongoose.connection.db, client: mongoose.connection.getClient() })
  app = createApp({ auth })
  await loadDemoAccounts(auth, PASSWORD)
})

afterAll(() => {
  vi.unstubAllEnvs()
})

describe('on an HTTPS site', () => {
  it('signs in with a Secure, httpOnly, SameSite=Lax session cookie', async () => {
    const res = await request(app)
      .post(`${AUTH}/sign-in/email`)
      .set('Origin', SITE)
      .send({ email: 'talent@hirengo.example', password: PASSWORD })
    expect(res.status).toBe(200)

    const cookie = (res.headers['set-cookie'] ?? []).find((line) =>
      line.startsWith('__Secure-hirengo.session_token='),
    )
    expect(cookie).toBeDefined()
    expect(cookie).toMatch(/;\s*Secure/i)
    expect(cookie).toMatch(/;\s*HttpOnly/i)
    expect(cookie).toMatch(/;\s*SameSite=Lax/i)
  })

  it('refuses a sign-in from another origin', async () => {
    const res = await request(app)
      .post(`${AUTH}/sign-in/email`)
      .set('Origin', 'http://hirengo.example')
      .send({ email: 'talent@hirengo.example', password: PASSWORD })
    expect(res.status).toBe(403)
  })

  it('tells browsers to upgrade insecure requests', async () => {
    const res = await request(app).get('/api/health')
    expect(res.headers['content-security-policy']).toContain('upgrade-insecure-requests')
  })
})

describe('behind the hosting proxy', () => {
  const latestSession = () =>
    mongoose.connection.db.collection('sessions').find().sort({ createdAt: -1 }).limit(1).next()

  const signIn = (headers) =>
    request(app)
      .post(`${AUTH}/sign-in/email`)
      .set({ Origin: SITE, ...headers })
      .send({ email: 'ngo-owner@hirengo.example', password: PASSWORD })

  it('gives the sign-in service the address the proxy saw', async () => {
    const res = await signIn({ 'X-Forwarded-For': '203.0.113.7' })
    expect(res.status).toBe(200)
    expect((await latestSession()).ipAddress).toBe('203.0.113.7')
  })

  it('ignores addresses a client adds itself', async () => {
    const res = await signIn({
      // The client's own guess comes first; the proxy appends the real address last.
      'X-Forwarded-For': '198.51.100.1, 203.0.113.8',
      'X-HireNGO-Client-IP': '198.51.100.2',
    })
    expect(res.status).toBe(200)
    expect((await latestSession()).ipAddress).toBe('203.0.113.8')
  })
})
