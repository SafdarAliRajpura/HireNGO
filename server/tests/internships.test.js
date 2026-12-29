// Internships: their terms on a role, the internships API and its filters, posting one, and moving
// roles posted with the old internship commitment (docs/MVP_SPEC.md, 7.6).
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { monthsOf } from '../src/constants/internships.js'
import AuditLog from '../src/models/AuditLog.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { opportunities as sampleRoles } from '../src/seed/opportunities.js'
import { loadSampleData } from '../src/seed/sampleData.js'
import { moveInternshipCommitments } from '../src/services/internshipBackfill.js'
import { istDateOf } from '../src/utils/istDate.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { DAY_MS } from './helpers/roles.js'

useTestDatabase()

const sampleInternships = sampleRoles.filter((role) => role.type === 'internship')
const titlesOf = (roles) => roles.map((role) => role.title).sort()
const monthsOfRole = (role) => monthsOf(role.internship.duration, role.internship.durationUnit)

let app
const list = (query = '') => request(app).get(`/api/v1/internships${query}`)

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Organization.init(), Membership.init(), Opportunity.init(), AuditLog.init()])
  await loadSampleData()
})

describe('the sample internships', () => {
  it('include internships paid and unpaid, with and without credit, in weeks and months', () => {
    expect(sampleInternships.length).toBeGreaterThanOrEqual(4)
    expect(sampleInternships.some((role) => role.internship.paid)).toBe(true)
    expect(sampleInternships.some((role) => !role.internship.paid)).toBe(true)
    expect(sampleInternships.some((role) => role.internship.credit)).toBe(true)
    expect(sampleInternships.some((role) => role.internship.durationUnit === 'weeks')).toBe(true)
    expect(sampleRoles.some((role) => role.commitment === 'internship')).toBe(false)
  })

  it('are saved with their length in months', async () => {
    const role = await Opportunity.findOne({ title: 'Biodiversity Survey Intern' }).lean()
    expect(role.internship).toMatchObject({ paid: true, stipend: 6000, duration: 8, durationUnit: 'weeks', months: 1.85 })
  })
})

describe('GET /api/v1/internships', () => {
  it('lists only open internships, each with its terms', async () => {
    const res = await list('?limit=48')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ total: sampleInternships.length, page: 1, pages: 1, limit: 48 })
    expect(titlesOf(res.body.items)).toEqual(titlesOf(sampleInternships))
    for (const item of res.body.items) {
      expect(item.type).toBe('internship')
      expect(item.internship).toEqual(expect.objectContaining({ paid: expect.any(Boolean), duration: expect.any(Number) }))
      expect(item).not.toHaveProperty('applyEmail')
    }
  })

  it.each([
    ['paid', (role) => role.internship.paid],
    ['unpaid', (role) => !role.internship.paid],
    ['10000', (role) => role.internship.paid && role.internship.stipend >= 10000],
    ['5000', (role) => role.internship.paid && role.internship.stipend >= 5000],
  ])('filters by stipend=%s', async (stipend, keep) => {
    const res = await list(`?stipend=${stipend}&limit=48`)
    expect(res.status).toBe(200)
    const expected = sampleInternships.filter(keep)
    expect(expected.length).toBeGreaterThan(0)
    expect(titlesOf(res.body.items)).toEqual(titlesOf(expected))
  })

  it('finds nothing above the highest stipend', async () => {
    const res = await list('?stipend=500000')
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(0)
  })

  it('keeps only internships that offer academic credit with credit=yes', async () => {
    const res = await list('?credit=yes&limit=48')
    const expected = sampleInternships.filter((role) => role.internship.credit)
    expect(titlesOf(res.body.items)).toEqual(titlesOf(expected))
  })

  it.each([
    ['up-to-1', 0, 1],
    ['1-3', 1, 3],
    ['3-6', 3, 6],
    ['6-12', 6, 12],
  ])('filters by duration=%s, counting weeks as months', async (duration, over, upTo) => {
    const res = await list(`?duration=${duration}&limit=48`)
    expect(res.status).toBe(200)
    const expected = sampleInternships.filter((role) => monthsOfRole(role) > over && monthsOfRole(role) <= upTo)
    expect(titlesOf(res.body.items)).toEqual(titlesOf(expected))
  })

  it('works with the listing filters every role has', async () => {
    const res = await list('?mode=remote&stipend=paid&q=maths')
    expect(titlesOf(res.body.items)).toEqual(['Learning Content Intern'])
    const byCause = await list('?category=animal-welfare&sdg=15')
    expect(titlesOf(byCause.body.items)).toEqual(['Shelter Care Intern'])
  })

  it.each([
    ['?stipend=lots', 'stipend'],
    ['?stipend=0', 'stipend'],
    ['?credit=no', 'credit'],
    ['?duration=forever', 'duration'],
    ['?type=job', 'type'],
  ])('refuses %s', async (query, field) => {
    const res = await list(query)
    expect(res.status).toBe(400)
    expect(res.body.fields).toHaveProperty(field)
  })

  it('is the same list the roles listing gives with type=internship', async () => {
    const [own, roles] = await Promise.all([list('?limit=48'), request(app).get('/api/v1/opportunities?type=internship&limit=48')])
    expect(titlesOf(roles.body.items)).toEqual(titlesOf(own.body.items))
  })
})

describe('GET /api/v1/internships/:slug', () => {
  it('shows an internship with its terms, and related internships only', async () => {
    const role = await Opportunity.findOne({ title: 'Public Health Research Intern' }).lean()
    const res = await request(app).get(`/api/v1/internships/${role.slug}`)
    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({
      title: 'Public Health Research Intern',
      internship: { paid: true, stipend: 10000, credit: true, credits: 4, duration: 3, durationUnit: 'months' },
    })
    expect(res.body.opportunity.organization).toMatchObject({ name: 'Sehat Saathi Health Trust', profile: true })
    expect(res.body.related.every((item) => item.type === 'internship')).toBe(true)
  })

  it('answers 404 for a role that is not an internship, or an address no role could have', async () => {
    const job = await Opportunity.findOne({ type: 'job' }).lean()
    expect((await request(app).get(`/api/v1/internships/${job.slug}`)).status).toBe(404)
    expect((await request(app).get(`/api/v1/opportunities/${job.slug}`)).status).toBe(200)
    expect((await request(app).get('/api/v1/internships/Not_A_Slug')).status).toBe(404)
  })
})

describe('the place lists for one type of role', () => {
  it('lists only the states and cities that have open internships', async () => {
    const states = await request(app).get('/api/v1/opportunities/states?type=internship')
    expect(states.status).toBe(200)
    const expected = [...new Set(sampleInternships.map((role) => role.location?.state).filter(Boolean))].sort()
    expect(states.body.states).toEqual(expected)

    const cities = await request(app).get('/api/v1/opportunities/cities?type=internship&state=Telangana')
    expect(cities.body.cities).toEqual(['Hyderabad'])
    expect((await request(app).get('/api/v1/opportunities/states?type=fellow')).status).toBe(400)
  })
})

// Posting an internship through the wizard's API.

const daysAhead = (days) => istDateOf(new Date(Date.now() + days * DAY_MS))

const READY = {
  title: 'Classroom Research Intern',
  type: 'internship',
  category: 'education',
  summary: 'Help us study how children learn to read in our evening centres.',
  responsibilities: ['Observe reading sessions', 'Write up what you find'],
  mode: 'on-site',
  location: { city: 'Pune', state: 'Maharashtra' },
  commitment: 'full-time',
  openings: 2,
  deadline: daysAhead(30),
  internship: { paid: true, stipend: 7000, credit: true, credits: 3, duration: 10, durationUnit: 'weeks' },
  applyEmail: 'interns@sevashiksha.org',
}

let made = 0

/** A verified NGO with its owner signed in: { client, base }. */
async function ngo() {
  made += 1
  const owner = await confirmedAccount(app, { accountType: 'ngo', name: 'Meera Iyer' })
  const created = await owner.client.post('/api/v1/orgs', {
    name: `Seva Interns Trust ${made}`,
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

describe('posting an internship', () => {
  it('saves its terms with a draft, and publishes it under /internships', async () => {
    const owner = await ngo()
    const created = await owner.client.post(owner.base, READY)
    expect(created.status).toBe(201)
    expect(created.body.opportunity.internship).toMatchObject({ ...READY.internship, months: 2.31 })
    expect(created.body.opportunity.pay).toBeNull()

    const published = await owner.client.post(`${owner.base}/${created.body.opportunity.id}/publish`)
    expect(published.status).toBe(200)
    expect(published.body.opportunity.status).toBe('open')
    const page = await request(app).get(`/api/v1/internships/${published.body.opportunity.slug}`)
    expect(page.status).toBe(200)
    expect(page.body.opportunity.internship).toMatchObject({ stipend: 7000, credits: 3, duration: 10 })
  })

  it('needs paid or unpaid, the stipend when paid, and the length before it goes live', async () => {
    const owner = await ngo()
    const bare = await owner.client.post(owner.base, { ...READY, internship: null })
    const first = await owner.client.post(`${owner.base}/${bare.body.opportunity.id}/publish`)
    expect(first.status).toBe(400)
    expect(first.body.fields).toMatchObject({
      'internship.paid': 'Say whether the internship pays a stipend.',
      'internship.duration': 'Say how long the internship lasts.',
    })

    const paid = await owner.client.post(owner.base, { ...READY, title: 'Paid Intern', internship: { paid: true, duration: 2 } })
    const second = await owner.client.post(`${owner.base}/${paid.body.opportunity.id}/publish`)
    expect(second.status).toBe(400)
    expect(second.body.fields).toEqual({ 'internship.stipend': 'Enter the monthly stipend, in rupees.' })
  })

  it('drops the stipend of an unpaid internship and the credits of one without credit', async () => {
    const owner = await ngo()
    const res = await owner.client.post(owner.base, {
      ...READY,
      internship: { paid: false, stipend: 5000, credit: false, credits: 4, duration: 3, durationUnit: 'months' },
    })
    expect(res.status).toBe(201)
    expect(res.body.opportunity.internship).toEqual({ paid: false, credit: false, duration: 3, durationUnit: 'months', months: 3 })
  })

  it.each([
    [{ duration: 53, durationUnit: 'weeks' }, 'internship.duration'],
    [{ duration: 13, durationUnit: 'months' }, 'internship.duration'],
    [{ duration: 2, durationUnit: 'years' }, 'internship.durationUnit'],
    [{ paid: true, stipend: 0 }, 'internship.stipend'],
    [{ credit: true, credits: 31 }, 'internship.credits'],
    [{ hours: 10 }, 'internship.hours'],
  ])('refuses the terms %o', async (terms, field) => {
    const owner = await ngo()
    const res = await owner.client.post(owner.base, { ...READY, internship: terms })
    expect(res.status).toBe(400)
    expect(res.body.fields).toHaveProperty(field)
  })

  it('refuses pay on an internship, and terms on any other role, once published', async () => {
    const owner = await ngo()
    const withPay = await owner.client.post(owner.base, { ...READY, pay: { min: 9000, period: 'month' } })
    const refused = await owner.client.post(`${owner.base}/${withPay.body.opportunity.id}/publish`)
    expect(refused.status).toBe(400)
    expect(refused.body.fields).toMatchObject({ pay: 'An internship has a stipend, not pay.' })

    const role = new Opportunity({
      ...READY,
      type: 'volunteer',
      slug: 'stray-terms',
      status: 'open',
      organization: new mongoose.Types.ObjectId(),
      organizationName: 'Seva Interns Trust',
      createdBy: new mongoose.Types.ObjectId(),
    })
    await expect(role.validate()).rejects.toThrow(/Only an internship has internship terms/)
  })

  it('loses its terms when the draft becomes a paid job, and keeps them when copied', async () => {
    const owner = await ngo()
    const created = await owner.client.post(owner.base, READY)
    const id = created.body.opportunity.id

    const copy = await owner.client.post(`${owner.base}/${id}/duplicate`)
    expect(copy.status).toBe(201)
    const copied = await Opportunity.findById(copy.body.opportunity.id).lean()
    expect(copied.internship).toMatchObject({ paid: true, stipend: 7000, duration: 10, durationUnit: 'weeks' })

    const changed = await owner.client.patch(`${owner.base}/${id}`, {
      type: 'job',
      internship: null,
      pay: { min: 20000, max: null, period: 'month' },
    })
    expect(changed.status).toBe(200)
    expect(changed.body.opportunity).toMatchObject({ type: 'job', internship: null, pay: { min: 20000 } })
  })

  it('does not count terms sent again unchanged as a change to a live internship', async () => {
    const owner = await ngo()
    const created = await owner.client.post(owner.base, READY)
    const id = created.body.opportunity.id
    await owner.client.post(`${owner.base}/${id}/publish`)

    const again = await owner.client.patch(`${owner.base}/${id}`, { internship: READY.internship })
    expect(again.status).toBe(200)
    expect(await AuditLog.countDocuments({ 'target.id': id, action: 'opportunity.edit' })).toBe(0)

    const longer = await owner.client.patch(`${owner.base}/${id}`, { internship: { ...READY.internship, duration: 12 } })
    expect(longer.body.opportunity.internship).toMatchObject({ duration: 12, months: 2.77 })
    const [entry] = await AuditLog.find({ 'target.id': id, action: 'opportunity.edit' }).lean()
    expect(entry.data.fields).toEqual(['internship'])
  })

  it('sends an internship with a stipend over ₹3,00,000 a month to review', async () => {
    const owner = await ngo()
    const created = await owner.client.post(owner.base, {
      ...READY,
      title: 'Very Well Paid Intern',
      internship: { ...READY.internship, stipend: 400000 },
    })
    const res = await owner.client.post(`${owner.base}/${created.body.opportunity.id}/publish`)
    expect(res.status).toBe(200)
    expect(res.body.opportunity.status).toBe('in_review')
    const role = await Opportunity.findById(created.body.opportunity.id).lean()
    expect(role.review.flags).toEqual([{ rule: 'pay-outlier', field: 'internship.stipend', match: '₹4,00,000 a month' }])
  })
})

describe('moving roles posted with the internship commitment', () => {
  it('makes each an internship, with its pay as the stipend, and leaves its last change time alone', async () => {
    const org = await Organization.findOne({ slug: 'gaon-sparsh' }).lean()
    const base = {
      organization: org._id,
      organizationName: org.name,
      category: 'rural-development',
      mode: 'remote',
      summary: 'An old internship.',
      status: 'open',
      listed: true,
      publishedAt: new Date(),
      deadline: new Date(Date.now() + 10 * DAY_MS),
      createdBy: org.createdBy,
      updatedAt: new Date('2026-01-05T10:00:00Z'),
    }
    // Written straight to the collection: the model no longer allows this commitment.
    await Opportunity.collection.insertMany([
      { ...base, title: 'Old Paid Intern', slug: 'old-paid-intern', type: 'job', commitment: 'internship', pay: { min: 9000, period: 'month' } },
      { ...base, title: 'Old Yearly Intern', slug: 'old-yearly-intern', type: 'job', commitment: 'internship', hoursPerWeek: 20, pay: { min: 120000, period: 'year' } },
      { ...base, title: 'Old Volunteer Intern', slug: 'old-volunteer-intern', type: 'volunteer', commitment: 'internship' },
    ])

    expect(await moveInternshipCommitments()).toBe(3)
    const moved = await Opportunity.find({ slug: /^old-/ }).sort({ slug: 1 }).lean()
    expect(moved.map((role) => [role.slug, role.type, role.commitment, role.internship, role.pay])).toEqual([
      ['old-paid-intern', 'internship', 'full-time', { paid: true, stipend: 9000, credit: false, durationUnit: 'months' }, undefined],
      ['old-volunteer-intern', 'internship', 'full-time', { paid: false, credit: false, durationUnit: 'months' }, undefined],
      ['old-yearly-intern', 'internship', 'part-time', { paid: true, stipend: 10000, credit: false, durationUnit: 'months' }, undefined],
    ])
    expect(moved.every((role) => role.updatedAt.toISOString() === '2026-01-05T10:00:00.000Z')).toBe(true)

    expect(await moveInternshipCommitments()).toBe(0)
  })
})
