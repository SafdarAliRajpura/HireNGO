// GET, PUT and PATCH /api/v1/me/profile and the CV: the talent profile that onboarding fills
// and the profile editor changes.
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import File from '../src/models/File.js'
import TalentProfile from '../src/models/TalentProfile.js'
import { memoryObjects } from '../src/services/storage.js'
import { AUTH, browser, createAuthApp, lastEmailTo, linkIn } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { PDF, PNG, sized } from './helpers/files.js'

useTestDatabase()

const PATH = '/api/v1/me/profile'

const POINTS = { name: 10, causes: 10, skills: 20, city: 10, headline: 15, background: 15, cv: 20 }

/** The completeness checklist with the given items done, in the profile card's order. */
const checklist = (...done) =>
  Object.entries(POINTS).map(([item, points]) => ({ item, points, done: done.includes(item) }))

const EMPTY = {
  name: 'Asha Rao',
  headline: '',
  about: '',
  intents: [],
  causes: [],
  skills: [],
  languages: [],
  availability: { hoursPerWeek: null, modes: [] },
  location: { city: '', state: '' },
  experience: [],
  education: [],
  links: [],
  cv: null,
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
      profile: { ...EMPTY, ...FILLED, completeness: 50, checklist: checklist('name', 'causes', 'skills', 'city') },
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

const MB = 1024 * 1024
const THIS_YEAR = new Date().getFullYear()

/** A month n months from now, as "2024-06". */
function monthFromNow(n) {
  const date = new Date()
  date.setDate(1)
  date.setMonth(date.getMonth() + n)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

describe('PATCH /api/v1/me/profile', () => {
  it('refuses an NGO account, and a save from another site', async () => {
    const ngo = await signedIn('ngo')
    expect((await ngo.client.patch(PATH, { headline: 'Teacher' })).body.code).toBe('WRONG_ACCOUNT_TYPE')

    const { client } = await signedIn()
    const res = await client.agent.patch(PATH).set('Origin', 'https://evil.example').send({ headline: 'Teacher' })
    expect(res.body.code).toBe('ORIGIN_NOT_ALLOWED')
  })

  it('changes only the fields sent, and the account name, and counts them', async () => {
    const { client, user } = await signedIn()
    await client.put(PATH, FILLED)

    const res = await client.patch(PATH, {
      name: '  Asha   R. Rao ',
      headline: '  Teacher and   youth mentor ',
      about: 'I teach maths.  \r\n\r\n\r\n\r\nI mentor girls in Pune. ',
    })

    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body.profile).toEqual({
      ...EMPTY,
      ...FILLED,
      name: 'Asha R. Rao',
      headline: 'Teacher and youth mentor',
      about: 'I teach maths.\n\nI mentor girls in Pune.',
      completeness: 65,
      checklist: checklist('name', 'causes', 'skills', 'city', 'headline'),
    })
    expect((await client.get(PATH)).body).toEqual(res.body)
    expect((await client.get('/api/v1/session')).body.user.name).toBe('Asha R. Rao')
    const stored = await TalentProfile.findOne({ user: user._id }).lean()
    expect(stored.completeness).toBe(65)
  })

  it('saves the lists, sorting roles newest first and courses latest first', async () => {
    const { client } = await signedIn()

    const res = await client.patch(PATH, {
      languages: [
        { name: ' Marathi ', level: 'native' },
        { name: 'English', level: 'fluent' },
      ],
      experience: [
        { title: 'Tutor', organization: 'Pratham', start: '2016-06', end: '2018-03', summary: '' },
        { title: ' Field   coordinator ', organization: 'Seva Shiksha', start: '2021-04', current: true, end: '2022-01' },
        { title: 'Teacher', organization: 'Teach for Pune', start: '2018-06', end: '2021-03', summary: 'Grade 6 maths.\r\nRan the library.' },
      ],
      education: [
        { institution: 'Savitribai Phule Pune University', qualification: 'BSc Mathematics', year: 2016 },
        { institution: 'IGNOU', qualification: 'MA Education' },
        { institution: 'IGNOU', qualification: 'BEd', year: 2018 },
      ],
      links: [
        { label: 'Portfolio', url: 'ashateaches.in/' },
        { label: 'Blog', url: 'https://medium.com/@asha?ref=1' },
      ],
    })

    expect(res.status).toBe(200)
    expect(res.body.profile).toMatchObject({
      languages: [
        { name: 'Marathi', level: 'native' },
        { name: 'English', level: 'fluent' },
      ],
      experience: [
        { title: 'Field coordinator', organization: 'Seva Shiksha', start: '2021-04', end: null, current: true, summary: '' },
        { title: 'Teacher', organization: 'Teach for Pune', start: '2018-06', end: '2021-03', current: false, summary: 'Grade 6 maths.\nRan the library.' },
        { title: 'Tutor', organization: 'Pratham', start: '2016-06', end: '2018-03', current: false, summary: '' },
      ],
      education: [
        { institution: 'IGNOU', qualification: 'BEd', year: 2018 },
        { institution: 'Savitribai Phule Pune University', qualification: 'BSc Mathematics', year: 2016 },
        { institution: 'IGNOU', qualification: 'MA Education', year: null },
      ],
      links: [
        { label: 'Portfolio', url: 'https://ashateaches.in' },
        { label: 'Blog', url: 'https://medium.com/@asha?ref=1' },
      ],
      completeness: 25,
      checklist: checklist('name', 'background'),
    })
  })

  it('counts education alone as background, and clears text and lists', async () => {
    const { client } = await signedIn()
    const studied = await client.patch(PATH, {
      headline: 'Student',
      education: [{ institution: 'Fergusson College', qualification: 'BA', year: THIS_YEAR + 2 }],
    })
    expect(studied.body.profile.completeness).toBe(40)

    const res = await client.patch(PATH, { headline: '', about: null, education: [], location: { city: ' ', state: '' } })

    expect(res.body.profile).toEqual(EMPTY)
  })

  it('keeps the editor’s fields when onboarding saves again', async () => {
    const { client } = await signedIn()
    await client.patch(PATH, { headline: 'Teacher', experience: [{ title: 'Tutor', organization: 'Pratham', start: '2016-06', current: true }] })

    const res = await client.put(PATH, FILLED)

    expect(res.body.profile).toMatchObject({ headline: 'Teacher', completeness: 80 })
    expect(res.body.profile.experience).toHaveLength(1)
  })

  it('changes nothing for an empty body', async () => {
    const { client } = await signedIn()
    await client.put(PATH, FILLED)

    const res = await client.patch(PATH, {})

    expect(res.status).toBe(200)
    expect(res.body.profile).toMatchObject({ ...FILLED, completeness: 50 })
  })

  const role = (fields) => ({ experience: [{ title: 'Tutor', organization: 'Pratham', start: '2016-06', end: '2018-03', ...fields }] })

  it.each([
    ['an empty name', { name: '  ' }, 'name', /Enter your name/],
    ['a name over 80 characters', { name: 'x'.repeat(81) }, 'name', /80 characters/],
    ['a headline over 120 characters', { headline: 'x'.repeat(121) }, 'headline', /120 characters/],
    ['an about over 2,000 characters', { about: 'x'.repeat(2001) }, 'about', /2000 characters/],
    ['a role without a title', role({ title: ' ' }), 'experience.0.title', /Enter your role/],
    ['a role without an organization', role({ organization: '' }), 'experience.0.organization', /worked or volunteered/],
    ['a start that is not a month', role({ start: '2016-13' }), 'experience.0.start', /such as 2024-06/],
    ['a start in the future', role({ start: monthFromNow(1), end: null, current: true }), 'experience.0.start', /future/],
    ['a start before 1950', role({ start: '1949-12' }), 'experience.0.start', /from 1950/],
    ['a past role without an end', role({ end: null }), 'experience.0.end', /mark it as your current role/],
    ['an end before the start', role({ end: '2016-05' }), 'experience.0.end', /before the start/],
    ['an end in the future', role({ end: monthFromNow(1) }), 'experience.0.end', /future/],
    ['a summary over 500 characters', role({ summary: 'x'.repeat(501) }), 'experience.0.summary', /500 characters/],
    ['more than 20 roles', { experience: Array.from({ length: 21 }, () => role({}).experience[0]) }, 'experience', /up to 20/],
    ['a course without an institution', { education: [{ institution: '', qualification: 'BA' }] }, 'education.0.institution', /school, college/],
    ['a course year before 1950', { education: [{ institution: 'DU', qualification: 'BA', year: 1949 }] }, 'education.0.year', /from 1950/],
    ['a course year too far ahead', { education: [{ institution: 'DU', qualification: 'BA', year: THIS_YEAR + 8 }] }, 'education.0.year', /from 1950/],
    ['a language level it does not know', { languages: [{ name: 'Hindi', level: 'expert' }] }, 'languages.0.level', /basic, fluent, native/],
    ['the same language twice', { languages: [{ name: 'Hindi', level: 'native' }, { name: 'hindi', level: 'basic' }] }, 'languages.1.name', /listed already/],
    ['a link that is not a web address', { links: [{ label: 'Site', url: 'javascript:alert(1)' }] }, 'links.0.url', /web address/],
    ['a link without a label', { links: [{ label: '', url: 'ashateaches.in' }] }, 'links.0.label', /Name the link/],
    ['more than 5 links', { links: Array.from({ length: 6 }, (_, i) => ({ label: `Link ${i}`, url: `site${i}.in` })) }, 'links', /up to 5/],
    ['a field it does not know', { handle: 'asha' }, 'handle', /Unknown field/],
    ['completeness from the client', { completeness: 100 }, 'completeness', /Unknown field/],
    ['a CV id from the client', { cv: '64b000000000000000000000' }, 'cv', /Unknown field/],
  ])('refuses %s with 400 VALIDATION_FAILED', async (_, body, field, message) => {
    const { client, user } = await signedIn()

    const res = await client.patch(PATH, body)

    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields[field]).toMatch(message)
    expect(await TalentProfile.countDocuments({ user: user._id })).toBe(0)
    expect((await client.get('/api/v1/session')).body.user.name).toBe('Asha Rao')
  })
})

describe('the CV', () => {
  const CV = `${PATH}/cv`
  const upload = (client, bytes = PDF, name = 'Asha Rao CV.pdf', type = 'application/pdf') =>
    client.upload(CV, bytes, { name, type, method: 'put' })

  it('stores a PDF as the CV, counts it and lets only its owner open it', async () => {
    const { client, user } = await signedIn()

    const res = await upload(client)

    expect(res.status).toBe(200)
    expect(res.body.profile.cv).toEqual({
      id: expect.any(String),
      name: 'Asha Rao CV.pdf',
      contentType: 'application/pdf',
      size: PDF.length,
      uploadedAt: expect.any(String),
    })
    expect(res.body.profile).toMatchObject({ completeness: 30, checklist: checklist('name', 'cv') })
    expect((await client.get(PATH)).body).toEqual(res.body)
    expect(await File.countDocuments({ owner: user._id, purpose: 'cv', organization: null })).toBe(1)

    const link = await client.get(`/api/v1/files/${res.body.profile.cv.id}/link`)
    expect(link.status).toBe(200)
    const file = await request(app).get(link.body.url)
    expect(file.headers['content-type']).toBe('application/pdf')
    expect(file.headers['content-disposition']).toMatch(/^attachment; filename="Asha Rao CV.pdf"/)

    const other = await signedIn()
    expect((await other.client.get(`/api/v1/files/${res.body.profile.cv.id}/link`)).status).toBe(404)
  })

  it('replaces the CV and deletes the old one', async () => {
    const { client, user } = await signedIn()
    const first = await upload(client, PDF, 'old.pdf')
    const objects = memoryObjects().size

    const second = await upload(client, sized(PDF, 2048), 'new.pdf')

    expect(second.body.profile.cv).toMatchObject({ name: 'new.pdf', size: 2048 })
    expect(second.body.profile.cv.id).not.toBe(first.body.profile.cv.id)
    expect(await File.countDocuments({ owner: user._id, purpose: 'cv' })).toBe(1)
    expect(memoryObjects().size).toBe(objects)
  })

  it('refuses anything but a PDF, a file over 5 MB and an empty upload', async () => {
    const { client, user } = await signedIn()

    const png = await upload(client, PNG, 'cv.png', 'image/png')
    expect(png.status).toBe(415)
    expect(png.body).toEqual({ message: 'This file is not a PDF. Choose a PDF file.', code: 'UNSUPPORTED_FILE_TYPE' })
    const big = await upload(client, sized(PDF, 5 * MB + 1))
    expect(big.status).toBe(413)
    expect(big.body.message).toBe('This file is larger than 5 MB. Choose a smaller one.')
    expect((await upload(client, Buffer.alloc(0))).body.code).toBe('FILE_MISSING')

    expect(await File.countDocuments({ owner: user._id })).toBe(0)
  })

  it('removes the CV', async () => {
    const { client, user } = await signedIn()
    await upload(client)

    const res = await client.delete(CV)

    expect(res.status).toBe(200)
    expect(res.body.profile).toEqual(EMPTY)
    expect(await File.countDocuments({ owner: user._id })).toBe(0)
    expect((await client.delete(CV)).status).toBe(200)
  })

  it('is only for job seekers and volunteers', async () => {
    const { client } = await signedIn('ngo')

    expect((await upload(client)).body.code).toBe('WRONG_ACCOUNT_TYPE')
    expect((await client.delete(CV)).body.code).toBe('WRONG_ACCOUNT_TYPE')
  })
})
