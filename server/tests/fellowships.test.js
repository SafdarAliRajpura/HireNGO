// Fellowships: their terms on a role, the fellowships API and its filters, and posting one
// (docs/MVP_SPEC.md, 7.6).
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { FELLOWSHIP_AUDIENCES } from '../src/constants/fellowships.js'
import AuditLog from '../src/models/AuditLog.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { opportunities as sampleRoles } from '../src/seed/opportunities.js'
import { loadSampleData } from '../src/seed/sampleData.js'
import { istDateOf } from '../src/utils/istDate.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { DAY_MS } from './helpers/roles.js'

useTestDatabase()

const sampleFellowships = sampleRoles.filter((role) => role.type === 'fellowship')
const titlesOf = (roles) => roles.map((role) => role.title).sort()
const daysAhead = (days) => istDateOf(new Date(Date.now() + days * DAY_MS))

let app
const list = (query = '') => request(app).get(`/api/v1/fellowships${query}`)

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Organization.init(), Membership.init(), Opportunity.init(), AuditLog.init()])
  await loadSampleData()
})

describe('the sample fellowships', () => {
  it('cover every length band and everyone who can apply', () => {
    expect(sampleFellowships.length).toBeGreaterThanOrEqual(4)
    const months = sampleFellowships.map((role) => role.fellowship.months)
    expect(months.some((count) => count <= 12)).toBe(true)
    expect(months.some((count) => count >= 13 && count <= 18)).toBe(true)
    expect(months.some((count) => count >= 19)).toBe(true)
    const audiences = new Set(sampleFellowships.flatMap((role) => role.fellowship.openTo))
    expect([...audiences].sort()).toEqual([...FELLOWSHIP_AUDIENCES].sort())
  })

  it('start on the first of a month, on or after their closing date, and ask for a CV', async () => {
    const roles = await Opportunity.find({ type: 'fellowship' }).lean()
    expect(roles).toHaveLength(sampleFellowships.length)
    for (const role of roles) {
      expect(role.fellowship.startDate).toMatch(/^\d{4}-\d{2}-01$/)
      expect(role.fellowship.startDate >= istDateOf(role.deadline)).toBe(true)
      expect(role.requiresCv).toBe(true)
    }
  })
})

describe('GET /api/v1/fellowships', () => {
  it('lists only open fellowships, each with its terms', async () => {
    const res = await list('?limit=48')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ total: sampleFellowships.length, page: 1, pages: 1, limit: 48 })
    expect(titlesOf(res.body.items)).toEqual(titlesOf(sampleFellowships))
    for (const item of res.body.items) {
      expect(item.type).toBe('fellowship')
      expect(item.fellowship).toEqual({
        stipend: expect.any(Number),
        months: expect.any(Number),
        startDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        openTo: expect.any(Array),
      })
      expect(item).not.toHaveProperty('applyEmail')
    }
  })

  it.each(['15000', '20000', '25000', '30000'])('filters by stipend=%s', async (stipend) => {
    const res = await list(`?stipend=${stipend}&limit=48`)
    expect(res.status).toBe(200)
    const expected = sampleFellowships.filter((role) => role.fellowship.stipend >= Number(stipend))
    expect(expected.length).toBeGreaterThan(0)
    expect(titlesOf(res.body.items)).toEqual(titlesOf(expected))
  })

  it.each([
    ['6-12', 6, 12],
    ['13-18', 13, 18],
    ['19-24', 19, 24],
  ])('filters by duration=%s', async (duration, min, max) => {
    const res = await list(`?duration=${duration}&limit=48`)
    expect(res.status).toBe(200)
    const expected = sampleFellowships.filter((role) => role.fellowship.months >= min && role.fellowship.months <= max)
    expect(expected.length).toBeGreaterThan(0)
    expect(titlesOf(res.body.items)).toEqual(titlesOf(expected))
  })

  it.each(['3', '6'])('keeps cohorts starting within %s months with starts=', async (starts) => {
    const until = new Date()
    until.setUTCMonth(until.getUTCMonth() + Number(starts))
    const roles = await Opportunity.find({ type: 'fellowship' }).lean()
    const expected = roles.filter((role) => role.fellowship.startDate <= istDateOf(until))
    const res = await list(`?starts=${starts}&limit=48`)
    expect(res.status).toBe(200)
    expect(titlesOf(res.body.items)).toEqual(titlesOf(expected))
  })

  it.each(FELLOWSHIP_AUDIENCES)('filters by openTo=%s', async (audience) => {
    const res = await list(`?openTo=${audience}&limit=48`)
    expect(res.status).toBe(200)
    const expected = sampleFellowships.filter((role) => role.fellowship.openTo.includes(audience))
    expect(titlesOf(res.body.items)).toEqual(titlesOf(expected))
  })

  it('works with the listing filters every role has', async () => {
    const hybrid = await list('?mode=hybrid')
    expect(titlesOf(hybrid.body.items)).toEqual(['Urban Climate Fellow'])
    const byCause = await list('?category=education&openTo=graduates&q=school')
    expect(titlesOf(byCause.body.items)).toEqual(['School Leadership Fellow'])
  })

  it.each([
    ['?stipend=lots', 'stipend'],
    ['?stipend=0', 'stipend'],
    ['?duration=6-24', 'duration'],
    ['?starts=12', 'starts'],
    ['?openTo=everyone', 'openTo'],
    ['?type=job', 'type'],
    ['?credit=yes', 'credit'],
  ])('refuses %s', async (query, field) => {
    const res = await list(query)
    expect(res.status).toBe(400)
    expect(res.body.fields).toHaveProperty(field)
  })

  it('is the same list the roles listing gives with type=fellowship', async () => {
    const [own, roles] = await Promise.all([list('?limit=48'), request(app).get('/api/v1/opportunities?type=fellowship&limit=48')])
    expect(roles.status).toBe(200)
    expect(titlesOf(roles.body.items)).toEqual(titlesOf(own.body.items))
  })
})

describe('GET /api/v1/fellowships/:slug', () => {
  it('shows a fellowship with its terms, and related fellowships only', async () => {
    const role = await Opportunity.findOne({ title: 'Rural Health Fellow' }).lean()
    const res = await request(app).get(`/api/v1/fellowships/${role.slug}`)
    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({
      title: 'Rural Health Fellow',
      fellowship: { stipend: 25000, months: 12, startDate: role.fellowship.startDate, openTo: ['graduates', 'postgraduates'] },
    })
    expect(res.body.opportunity.organization).toMatchObject({ name: 'Sehat Saathi Health Trust', profile: true })
    expect(res.body.related.every((item) => item.type === 'fellowship')).toBe(true)
  })

  it('answers 404 for a role that is not a fellowship, or an address no role could have', async () => {
    const internship = await Opportunity.findOne({ type: 'internship' }).lean()
    expect((await request(app).get(`/api/v1/fellowships/${internship.slug}`)).status).toBe(404)
    expect((await request(app).get(`/api/v1/opportunities/${internship.slug}`)).status).toBe(200)
    const res = await request(app).get('/api/v1/fellowships/Not_A_Slug')
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('There is no fellowship at this address.')
  })
})

describe('the place lists for fellowships', () => {
  it('lists only the states and cities that have open fellowships', async () => {
    const states = await request(app).get('/api/v1/opportunities/states?type=fellowship')
    expect(states.status).toBe(200)
    const expected = [...new Set(sampleFellowships.map((role) => role.location?.state).filter(Boolean))].sort()
    expect(states.body.states).toEqual(expected)

    const cities = await request(app).get('/api/v1/opportunities/cities?type=fellowship&state=Jharkhand')
    expect(cities.body.cities).toEqual(['Khunti'])
  })
})

// Posting a fellowship through the wizard's API.

const READY = {
  title: 'Community Learning Fellow',
  type: 'fellowship',
  category: 'education',
  summary: 'A year running evening learning centres with first-generation learners in Pune.',
  responsibilities: ['Run two evening centres', 'Train local volunteers'],
  mode: 'on-site',
  location: { city: 'Pune', state: 'Maharashtra' },
  commitment: 'full-time',
  openings: 4,
  deadline: daysAhead(30),
  fellowship: { stipend: 20000, months: 12, startDate: daysAhead(60), openTo: ['professionals', 'graduates'] },
  applyEmail: 'fellows@sevashiksha.org',
}

let made = 0

/** A verified NGO with its owner signed in: { client, base }. */
async function ngo() {
  made += 1
  const owner = await confirmedAccount(app, { accountType: 'ngo', name: 'Meera Iyer' })
  const created = await owner.client.post('/api/v1/orgs', {
    name: `Seva Fellows Trust ${made}`,
    legalType: 'trust',
    description: 'We run evening learning centres for first-generation learners in Pune.',
    website: 'https://sevashiksha.org',
    email: 'contact@sevashiksha.org',
    phone: '+91 98765 43210',
    city: 'Pune',
    state: 'Maharashtra',
    causes: ['education'],
  })
  expect(created.status).toBe(201)
  const org = created.body.organization
  await Organization.updateOne({ _id: org.id }, { $set: { 'verification.status': 'verified' } })
  return { ...owner, base: `/api/v1/orgs/${org.id}/opportunities` }
}

/** A draft with `fields` over READY, and the answer to publishing it. */
async function publishDraft(owner, fields) {
  const created = await owner.client.post(owner.base, { ...READY, ...fields })
  expect(created.status).toBe(201)
  return owner.client.post(`${owner.base}/${created.body.opportunity.id}/publish`)
}

describe('posting a fellowship', () => {
  it('saves its terms with a draft, who can apply in the usual order, and publishes it under /fellowships', async () => {
    const owner = await ngo()
    const created = await owner.client.post(owner.base, READY)
    expect(created.status).toBe(201)
    expect(created.body.opportunity.fellowship).toEqual({ ...READY.fellowship, openTo: ['graduates', 'professionals'] })
    expect(created.body.opportunity.pay).toBeNull()

    const published = await owner.client.post(`${owner.base}/${created.body.opportunity.id}/publish`)
    expect(published.status).toBe(200)
    expect(published.body.opportunity.status).toBe('open')
    const page = await request(app).get(`/api/v1/fellowships/${published.body.opportunity.slug}`)
    expect(page.status).toBe(200)
    expect(page.body.opportunity.fellowship).toMatchObject({ stipend: 20000, months: 12, startDate: READY.fellowship.startDate })
  })

  it('needs the stipend, the length, the cohort start and who can apply before it goes live', async () => {
    const owner = await ngo()
    const res = await publishDraft(owner, { fellowship: null })
    expect(res.status).toBe(400)
    expect(res.body.fields).toMatchObject({
      'fellowship.stipend': 'Enter the monthly stipend, in rupees.',
      'fellowship.months': 'Say how many months the fellowship lasts, from 6 to 24.',
      'fellowship.startDate': 'Set the date the cohort starts.',
      'fellowship.openTo': 'Say who can apply.',
    })
  })

  it('starts the cohort on or after the closing date, and within a year', async () => {
    const owner = await ngo()
    const early = await publishDraft(owner, { title: 'Early Fellow', fellowship: { ...READY.fellowship, startDate: daysAhead(10) } })
    expect(early.status).toBe(400)
    expect(early.body.fields).toEqual({ 'fellowship.startDate': 'The cohort must start on or after the closing date.' })

    const late = await publishDraft(owner, { title: 'Late Fellow', fellowship: { ...READY.fellowship, startDate: daysAhead(400) } })
    expect(late.status).toBe(400)
    expect(late.body.fields).toEqual({ 'fellowship.startDate': 'The cohort must start within a year from today.' })

    const sameDay = await publishDraft(owner, { title: 'Prompt Fellow', fellowship: { ...READY.fellowship, startDate: READY.deadline } })
    expect(sameDay.status).toBe(200)
  })

  it.each([
    [{ months: 5 }, 'fellowship.months'],
    [{ months: 25 }, 'fellowship.months'],
    [{ months: 12.5 }, 'fellowship.months'],
    [{ stipend: 0 }, 'fellowship.stipend'],
    [{ startDate: '2027-02-30' }, 'fellowship.startDate'],
    [{ openTo: ['everyone'] }, 'fellowship.openTo.0'],
    [{ openTo: 'graduates' }, 'fellowship.openTo'],
    [{ hours: 10 }, 'fellowship.hours'],
  ])('refuses the terms %o', async (terms, field) => {
    const owner = await ngo()
    const res = await owner.client.post(owner.base, { ...READY, fellowship: terms })
    expect(res.status).toBe(400)
    expect(res.body.fields).toHaveProperty(field)
  })

  it('refuses pay on a fellowship, and fellowship terms on any other role, once published', async () => {
    const owner = await ngo()
    const refused = await publishDraft(owner, { pay: { min: 9000, period: 'month' } })
    expect(refused.status).toBe(400)
    expect(refused.body.fields).toMatchObject({ pay: 'A fellowship has a stipend, not pay.' })

    const role = new Opportunity({
      ...READY,
      type: 'internship',
      internship: { paid: false, duration: 2 },
      slug: 'stray-fellowship-terms',
      status: 'open',
      deadline: new Date(Date.now() + 30 * DAY_MS),
      organization: new mongoose.Types.ObjectId(),
      organizationName: 'Seva Fellows Trust',
      createdBy: new mongoose.Types.ObjectId(),
    })
    await expect(role.validate()).rejects.toThrow(/Only a fellowship has fellowship terms/)
  })

  it('loses its terms when the draft becomes a volunteer role, and keeps them when copied', async () => {
    const owner = await ngo()
    const created = await owner.client.post(owner.base, READY)
    const id = created.body.opportunity.id

    const copy = await owner.client.post(`${owner.base}/${id}/duplicate`)
    expect(copy.status).toBe(201)
    const copied = await Opportunity.findById(copy.body.opportunity.id).lean()
    expect(copied.fellowship).toMatchObject({ stipend: 20000, months: 12, openTo: ['graduates', 'professionals'] })

    const changed = await owner.client.patch(`${owner.base}/${id}`, { type: 'volunteer', fellowship: null })
    expect(changed.status).toBe(200)
    expect(changed.body.opportunity).toMatchObject({ type: 'volunteer', fellowship: null })
  })

  it('does not count terms sent again unchanged as a change to a live fellowship', async () => {
    const owner = await ngo()
    const created = await owner.client.post(owner.base, READY)
    const id = created.body.opportunity.id
    await owner.client.post(`${owner.base}/${id}/publish`)

    // Saved as graduates then professionals: the same people in another order are the same terms.
    const again = await owner.client.patch(`${owner.base}/${id}`, { fellowship: READY.fellowship })
    expect(again.status).toBe(200)
    expect(await AuditLog.countDocuments({ 'target.id': id, action: 'opportunity.edit' })).toBe(0)

    const longer = await owner.client.patch(`${owner.base}/${id}`, { fellowship: { ...READY.fellowship, months: 18 } })
    expect(longer.body.opportunity.fellowship).toMatchObject({ months: 18 })
    const [entry] = await AuditLog.find({ 'target.id': id, action: 'opportunity.edit' }).lean()
    expect(entry.data.fields).toEqual(['fellowship'])
  })

  it('sends a fellowship with a stipend over ₹3,00,000 a month to review', async () => {
    const owner = await ngo()
    const created = await owner.client.post(owner.base, {
      ...READY,
      title: 'Very Well Paid Fellow',
      fellowship: { ...READY.fellowship, stipend: 400000 },
    })
    const res = await owner.client.post(`${owner.base}/${created.body.opportunity.id}/publish`)
    expect(res.status).toBe(200)
    expect(res.body.opportunity.status).toBe('in_review')
    const role = await Opportunity.findById(created.body.opportunity.id).lean()
    expect(role.review.flags).toEqual([{ rule: 'pay-outlier', field: 'fellowship.stipend', match: '₹4,00,000 a month' }])
  })
})
