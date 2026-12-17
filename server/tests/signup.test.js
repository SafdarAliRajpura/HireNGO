// The sign-up rules that came with the sign-up pages: a name, consent to the Terms and Privacy
// Policy stored with their versions, and no breached passwords (docs/MVP_SPEC.md, 6.1 and 7.1).
import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { privacy } from '../../client/src/data/legal/privacy.js'
import { terms } from '../../client/src/data/legal/terms.js'
import { LEGAL_VERSIONS } from '../src/constants/legal.js'
import { AUTH, browser, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

const PASSWORD = 'woven threads 2027'
const BREACHED = 'password1234'

let app
let people = 0

beforeAll(() => {
  app = createAuthApp()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const users = () => mongoose.connection.db.collection('users')
const newEmail = () => `signup${++people}@test.example`

function signUp(target, overrides = {}) {
  const body = {
    name: 'Asha Rao',
    email: newEmail(),
    password: PASSWORD,
    accountType: 'talent',
    ageConfirmed: true,
    acceptedTerms: true,
    callbackURL: '/verify-email',
    ...overrides,
  }
  return browser(target).post(`${AUTH}/sign-up/email`, body).then((res) => ({ res, body }))
}

describe('sign-up details', () => {
  it('stores the accepted Terms and Privacy versions with the new account (T-01)', async () => {
    const before = new Date()
    const { res, body } = await signUp(app, { name: '  Asha Rao  ' })
    expect(res.status).toBe(200)

    const user = await users().findOne({ email: body.email })
    expect(user.name).toBe('Asha Rao')
    expect(user.ageConfirmedAt).toBeInstanceOf(Date)
    expect(user.consents).toEqual([
      { kind: 'terms', version: LEGAL_VERSIONS.terms, at: expect.any(Date) },
      { kind: 'privacy', version: LEGAL_VERSIONS.privacy, at: expect.any(Date) },
    ])
    expect(user.consents[0].at.getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000)
  })

  it('refuses a sign-up that does not accept the Terms, and creates no account', async () => {
    const { res, body } = await signUp(app, { acceptedTerms: false })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields).toEqual({ acceptedTerms: 'Accept the Terms of Service and Privacy Policy to continue.' })
    expect(await users().countDocuments({ email: body.email })).toBe(0)
  })

  it('needs a name of 1 to 80 characters', async () => {
    const blank = await signUp(app, { name: '   ' })
    expect(blank.res.status).toBe(400)
    expect(blank.res.body.fields.name).toBe('Enter your name.')

    const long = await signUp(app, { name: 'A'.repeat(81) })
    expect(long.res.status).toBe(400)
    expect(long.res.body.fields.name).toBe('Keep your name to 80 characters or fewer.')

    expect(await users().countDocuments({ email: { $in: [blank.body.email, long.body.email] } })).toBe(0)
  })

  it('leaves the consents of an existing account alone when its email signs up again', async () => {
    const { body } = await signUp(app)
    const first = await users().findOne({ email: body.email })

    const again = await signUp(app, { email: body.email, name: 'Someone Else' })
    expect(again.res.status).toBe(200)

    const after = await users().findOne({ email: body.email })
    expect(after.name).toBe('Asha Rao')
    expect(after.consents).toEqual(first.consents)
  })
})

describe('breached passwords', () => {
  let checked

  beforeAll(() => {
    checked = createAuthApp({ checkBreachedPasswords: true })
  })

  /** Stands in for Have I Been Pwned: the range it returns lists `password` when breached is true. */
  function stubBreachService(password, breached) {
    const hash = createHash('sha1').update(password).digest('hex').toUpperCase()
    const lines = ['0018A45C4D1DEF81644B54AB7F969B88D65:1', '00D4F6E8FA6EECAD2A3AA415EEC418D38EC:2']
    if (breached) lines.push(`${hash.slice(5)}:42`)
    const fetch = vi.fn(async () => new Response(lines.join('\r\n'), { headers: { 'content-type': 'text/plain' } }))
    vi.stubGlobal('fetch', fetch)
    return { fetch, hash }
  }

  it('refuses a password found in a breach, sending only the start of its hash', async () => {
    const { fetch, hash } = stubBreachService(BREACHED, true)
    const { res, body } = await signUp(checked, { password: BREACHED })

    expect(res.status).toBe(400)
    expect(res.body.code).toBe('PASSWORD_COMPROMISED')
    expect(res.body.message).toBe(
      'This password has appeared in a data breach, so it is easy to guess. Choose a different one.',
    )
    expect(await users().countDocuments({ email: body.email })).toBe(0)

    const url = String(fetch.mock.calls[0][0])
    expect(url).toBe(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`)
    expect(url).not.toContain(hash.slice(5))
  })

  it('accepts a password that is not on the list', async () => {
    stubBreachService(PASSWORD, false)
    const { res } = await signUp(checked)
    expect(res.status).toBe(200)
  })
})

describe('legal versions', () => {
  it('match the dates shown on the Terms and Privacy pages', () => {
    expect(LEGAL_VERSIONS).toEqual({ terms: terms.lastUpdated, privacy: privacy.lastUpdated })
  })
})
