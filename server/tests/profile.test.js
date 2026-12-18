// GET and PUT /api/v1/me/profile: the talent profile that onboarding fills.
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import TalentProfile from '../src/models/TalentProfile.js'
import { AUTH, browser, createAuthApp, lastEmailTo, linkIn } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

const PATH = '/api/v1/me/profile'

const POINTS = { name: 10, causes: 10, skills: 20, city: 10, headline: 15, background: 15, cv: 20 }

/** The completeness checklist with the given items done, in the profile card's order. */
const checklist = (...done) =>
  Object.entries(POINTS).map(([item, points]) => ({ item, points, done: done.includes(item) }))

const EMPTY = {
  intents: [],
  causes: [],
  skills: [],
  availability: { hoursPerWeek: null, modes: [] },
  location: { city: '', state: '' },
  completeness: 10,
  checklist: checklist('name'),
  onboarded: false,
}

const FILLED = {
  intents: ['volunteer', 'job'],
  causes: ['education', 'environment'],
  skills: ['Teaching', 'Data entry', 'Hindi'],
  availability: { hoursPerWeek: 8, modes: ['remote', 'hybrid'] },
  location: { city: 'Pune', state: 'Maharashtra' },
}

let app

beforeAll(async () => {
  app = createAuthApp()
  await TalentProfile.init()
})

let count = 0

/** A confirmed account of the given type, signed in on the returned client. */
async function signedIn(accountType = 'talent') {
  count += 1
  const email = `profile-${count}@test.example`
  const client = browser(app)
  await client.post(`${AUTH}/sign-up/email`, {
    name: 'Asha Rao',
    email,
    password: 'woven threads 2027',
    accountType,
    ageConfirmed: true,
    acceptedTerms: true,
  })
  expect((await client.get(linkIn(lastEmailTo(email)))).status).toBe(302)
  const user = await mongoose.connection.db.collection('users').findOne({ email })
  return { client, user }
}

describe('who can use the profile', () => {
  it('asks a visitor to sign in', async () => {
    expect((await request(app).get(PATH)).status).toBe(401)
    expect((await browser(app).put(PATH, FILLED)).status).toBe(401)
  })

  it('refuses an NGO account with 403 WRONG_ACCOUNT_TYPE', async () => {
    const { client } = await signedIn('ngo')

    for (const res of [await client.get(PATH), await client.put(PATH, FILLED)]) {
      expect(res.status).toBe(403)
      expect(res.body).toEqual({
        message: 'This is only for job seeker and volunteer accounts.',
        code: 'WRONG_ACCOUNT_TYPE',
      })
    }
    expect(await TalentProfile.countDocuments()).toBe(0)
  })

  it('refuses a save from another site', async () => {
    const { client } = await signedIn()

    const res = await client.agent.put(PATH).set('Origin', 'https://evil.example').send(FILLED)

    expect(res.status).toBe(403)
    expect(res.body.code).toBe('ORIGIN_NOT_ALLOWED')
  })
})

describe('GET /api/v1/me/profile', () => {
  it('gives an empty profile before the first save, worth 10 for the name, never cached', async () => {
    const { client } = await signedIn()

    const res = await client.get(PATH)

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ profile: EMPTY })
    expect(res.headers['cache-control']).toBe('no-store')
  })
})

describe('PUT /api/v1/me/profile', () => {
  it('saves the profile, works out completeness and gives the same back on GET', async () => {
    const { client, user } = await signedIn()

    const saved = await client.put(PATH, FILLED)

    expect(saved.status).toBe(200)
    expect(saved.body).toEqual({
      profile: { ...FILLED, completeness: 50, checklist: checklist('name', 'causes', 'skills', 'city'), onboarded: false },
    })
    expect((await client.get(PATH)).body).toEqual(saved.body)

    const stored = await TalentProfile.findOne({ user: user._id }).lean()
    expect(stored).toMatchObject({ completeness: 50, onboardedAt: null })
  })

  it('tidies skills and keeps each value once', async () => {
    const { client } = await signedIn()

    const res = await client.put(PATH, {
      intents: ['job', 'job'],
      causes: ['education', 'education'],
      skills: ['  Data   entry ', 'data entry', 'Teaching', 'TEACHING'],
      availability: { modes: ['remote', 'remote'] },
      location: { city: '  Navi   Mumbai ' },
    })

    expect(res.status).toBe(200)
    expect(res.body.profile).toMatchObject({
      intents: ['job'],
      causes: ['education'],
      skills: ['Data entry', 'Teaching'],
      availability: { hoursPerWeek: null, modes: ['remote'] },
      location: { city: 'Navi Mumbai', state: '' },
    })
  })

  it('replaces the whole profile, so a field left out is emptied', async () => {
    const { client } = await signedIn()
    await client.put(PATH, FILLED)

    const res = await client.put(PATH, { causes: ['healthcare'] })

    expect(res.body.profile).toEqual({
      ...EMPTY,
      causes: ['healthcare'],
      completeness: 20,
      checklist: checklist('name', 'causes'),
    })
  })

  it('records the end of onboarding once, keeping the first time', async () => {
    const { client, user } = await signedIn()

    const first = await client.put(PATH, { ...FILLED, onboarded: true })
    const { onboardedAt } = await TalentProfile.findOne({ user: user._id }).lean()
    await new Promise((resolve) => setTimeout(resolve, 5))
    const again = await client.put(PATH, { ...FILLED, onboarded: true })
    const later = await client.put(PATH, FILLED)

    expect(first.body.profile.onboarded).toBe(true)
    expect(again.body.profile.onboarded).toBe(true)
    expect(later.body.profile.onboarded).toBe(true)
    expect(onboardedAt).toBeInstanceOf(Date)
    expect((await TalentProfile.findOne({ user: user._id }).lean()).onboardedAt).toEqual(onboardedAt)
  })

  it('records the end of onboarding after earlier saves', async () => {
    const { client, user } = await signedIn()
    await client.put(PATH, { intents: ['job'] })
    await client.put(PATH, FILLED)

    const res = await client.put(PATH, { ...FILLED, onboarded: true })

    expect(res.body.profile.onboarded).toBe(true)
    expect((await TalentProfile.findOne({ user: user._id }).lean()).onboardedAt).toBeInstanceOf(Date)
    expect((await client.get(PATH)).body.profile.onboarded).toBe(true)
  })

  it('lets a person skip everything and still finish', async () => {
    const { client } = await signedIn()

    const res = await client.put(PATH, { onboarded: true })

    expect(res.status).toBe(200)
    expect(res.body.profile).toEqual({ ...EMPTY, onboarded: true })
  })

  it('keeps one profile per person', async () => {
    const { client, user } = await signedIn()

    await Promise.all([client.put(PATH, FILLED), client.put(PATH, FILLED), client.put(PATH, FILLED)])

    expect(await TalentProfile.countDocuments({ user: user._id })).toBe(1)
  })

  it.each([
    ['a project intent', { intents: ['project'] }, 'intents.0', /Projects are coming soon/],
    ['an unknown cause', { causes: ['sports'] }, 'causes.0', /Unknown cause/],
    ['more than 30 skills', { skills: Array.from({ length: 31 }, (_, i) => `Skill ${i}`) }, 'skills', /up to 30/],
    ['a blank skill', { skills: ['  '] }, 'skills.0', /blank/],
    ['a skill over 50 characters', { skills: ['x'.repeat(51)] }, 'skills.0', /50 characters/],
    ['0 hours', { availability: { hoursPerWeek: 0 } }, 'availability.hoursPerWeek', /1 to 60/],
    ['61 hours', { availability: { hoursPerWeek: 61 } }, 'availability.hoursPerWeek', /1 to 60/],
    ['part hours', { availability: { hoursPerWeek: 2.5 } }, 'availability.hoursPerWeek', /whole number/],
    ['hours as text', { availability: { hoursPerWeek: '10' } }, 'availability.hoursPerWeek', /whole number/],
    ['an unknown work mode', { availability: { modes: ['office'] } }, 'availability.modes.0', /Unknown work mode/],
    ['a state outside India', { location: { state: 'Texas' } }, 'location.state', /state or union territory/],
    ['a city over 80 characters', { location: { city: 'x'.repeat(81) } }, 'location.city', /80 characters/],
    ['a field it does not know', { headline: 'Teacher' }, 'headline', /Unknown field/],
    ['completeness from the client', { completeness: 100 }, 'completeness', /Unknown field/],
  ])('refuses %s with 400 VALIDATION_FAILED', async (_, body, field, message) => {
    const { client } = await signedIn()

    const res = await client.put(PATH, body)

    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields[field]).toMatch(message)
    expect(await TalentProfile.countDocuments({ completeness: 100 })).toBe(0)
  })
})
