// UN Sustainable Development Goals on NGOs and roles: where they start, how they are changed and
// checked, the ?sdg= filter on the directory and the listing, and the fill-in for older data.
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { SAMPLE_CREATOR_ID } from '../src/constants/organizations.js'
import { sdgsForCauses } from '../src/constants/sdgs.js'
import AuditLog from '../src/models/AuditLog.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { loadSampleData } from '../src/seed/sampleData.js'
import { backfillSdgs } from '../src/services/sdgBackfill.js'
import { openFilter } from '../src/services/openRoles.js'
import { istDateOf } from '../src/utils/istDate.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { DAY_MS } from './helpers/roles.js'

useTestDatabase()

const ORG_BODY = {
  name: 'Seva Shiksha Trust',
  legalType: 'trust',
  description: 'We run evening learning centres for first-generation learners in Pune.',
  email: 'contact@sevashiksha.org',
  phone: '+91 98765 43210',
  city: 'Pune',
  state: 'Maharashtra',
  causes: ['education', 'child-welfare'],
}

const READY = {
  title: 'Programme Coordinator',
  type: 'volunteer',
  category: 'education',
  summary: 'Run three evening learning centres in Pune.',
  responsibilities: ['Plan the weekly lessons'],
  mode: 'remote',
  commitment: 'part-time',
  openings: 1,
  deadline: istDateOf(new Date(Date.now() + 30 * DAY_MS)),
  applyEmail: 'jobs@sevashiksha.org',
}

let app
let made = 0

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Organization.init(), Membership.init(), Opportunity.init(), AuditLog.init()])
  await loadSampleData()
})

/** A verified NGO made through the API, its owner signed in: { client, org, base }. */
async function ngo(body = {}) {
  made += 1
  const owner = await confirmedAccount(app, { accountType: 'ngo' })
  const created = await owner.client.post('/api/v1/orgs', { ...ORG_BODY, name: `Goal Trust ${made}`, ...body })
  expect(created.status).toBe(201)
  const org = created.body.organization
  await Organization.updateOne({ _id: org.id }, { $set: { 'verification.status': 'verified' } })
  return { ...owner, org, base: `/api/v1/orgs/${org.id}/opportunities` }
}

describe('the goals a cause works towards', () => {
  it('gives each cause’s closest goal first, lowest number first, up to the limit', () => {
    expect(sdgsForCauses(['education'])).toEqual([4])
    expect(sdgsForCauses(['education', 'child-welfare'])).toEqual([2, 3, 4, 16])
    expect(sdgsForCauses(['rural-development', 'women-empowerment', 'environment'])).toEqual([1, 2, 5, 8, 13])
    expect(sdgsForCauses(['child-welfare'], 2)).toEqual([3, 16])
    expect(sdgsForCauses([])).toEqual([])
  })
})

describe('an NGO’s goals', () => {
  it('start with its causes’ goals when it names none', async () => {
    const { org } = await ngo()
    expect(org.sdgs).toEqual([2, 3, 4, 16])
  })

  it('keep the goals it names, once each and lowest first', async () => {
    const { org } = await ngo({ sdgs: [16, 4, 4] })
    expect(org.sdgs).toEqual([4, 16])
  })

  it('change at /orgs/:orgId, from 1 to 5 known goals', async () => {
    const { client, org } = await ngo()
    const changed = await client.patch(`/api/v1/orgs/${org.id}`, { sdgs: [10, 5] })
    expect(changed.status).toBe(200)
    expect(changed.body.organization.sdgs).toEqual([5, 10])

    for (const [sdgs, message] of [
      [[], 'Pick at least one goal.'],
      [[1, 2, 3, 4, 5, 6], 'Pick up to 5 goals.'],
      [[18], 'Unknown goal. Use goal numbers from 1 to 17.'],
      ['4', 'Goals must be a list of goal numbers.'],
    ]) {
      const res = await client.patch(`/api/v1/orgs/${org.id}`, { sdgs })
      expect(res.status).toBe(400)
      expect(res.body.fields.sdgs ?? res.body.fields['sdgs.0']).toBe(message)
    }
  })
})

describe('a role’s goals', () => {
  it('start as its organization’s, up to three, and copy with the role', async () => {
    const owner = await ngo({ causes: ['rural-development', 'women-empowerment'] })
    expect(owner.org.sdgs).toEqual([1, 2, 5, 8])

    const res = await owner.client.post(owner.base, { title: 'Field Officer' })
    expect(res.status).toBe(201)
    expect(res.body.opportunity.sdgs).toEqual([1, 2, 5])

    const copy = await owner.client.post(`${owner.base}/${res.body.opportunity.id}/duplicate`)
    expect(copy.status).toBe(201)
    expect((await Opportunity.findById(copy.body.opportunity.id).lean()).sdgs).toEqual([1, 2, 5])
  })

  it('take the goals the wizard sends, up to three', async () => {
    const owner = await ngo()
    const res = await owner.client.post(owner.base, { ...READY, sdgs: [4, 10, 4] })
    expect(res.body.opportunity.sdgs).toEqual([4, 10])

    const tooMany = await owner.client.patch(`${owner.base}/${res.body.opportunity.id}`, { sdgs: [1, 2, 3, 4] })
    expect(tooMany.status).toBe(400)
    expect(tooMany.body.fields.sdgs).toBe('Pick up to 3 goals.')
  })

  it('need at least one before the role goes live', async () => {
    const owner = await ngo()
    const { body } = await owner.client.post(owner.base, { ...READY, sdgs: [] })
    const res = await owner.client.post(`${owner.base}/${body.opportunity.id}/publish`)
    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({ sdgs: 'Pick at least one UN goal the role works towards.' })

    await owner.client.patch(`${owner.base}/${body.opportunity.id}`, { sdgs: [4] })
    const published = await owner.client.post(`${owner.base}/${body.opportunity.id}/publish`)
    expect(published.status).toBe(200)
    const page = await request(app).get(`/api/v1/opportunities/${published.body.opportunity.slug}`)
    expect(page.body.opportunity.sdgs).toEqual([4])
  })
})

describe('the ?sdg= filter', () => {
  it('gives the sample NGOs and roles their causes’ goals', async () => {
    const orgs = await Organization.find({ createdBy: SAMPLE_CREATOR_ID }).lean()
    expect(orgs.length).toBeGreaterThan(0)
    for (const org of orgs) expect(org.sdgs).toEqual(sdgsForCauses(org.causes))
    const roles = await Opportunity.find({ createdBy: SAMPLE_CREATOR_ID }).lean()
    for (const role of roles) expect(role.sdgs).toEqual(sdgsForCauses([role.category], 3))
  })

  it('finds the NGOs working towards a goal', async () => {
    const res = await request(app).get('/api/v1/ngos?sdg=15&limit=48')
    expect(res.status).toBe(200)
    expect(res.body.total).toBeGreaterThan(0)
    for (const item of res.body.items) expect(item.sdgs).toContain(15)
    const all = await request(app).get('/api/v1/ngos?limit=48')
    expect(res.body.total).toBe(all.body.items.filter((item) => item.sdgs.includes(15)).length)
  })

  it('finds the open roles working towards a goal', async () => {
    const res = await request(app).get('/api/v1/opportunities?sdg=4&limit=48')
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(await Opportunity.countDocuments({ ...openFilter(), sdgs: 4 }))
    expect(res.body.total).toBeGreaterThan(0)
    for (const item of res.body.items) expect(item.sdgs).toContain(4)
  })

  it.each(['0', '18', 'four', '4.5'])('refuses ?sdg=%s', async (value) => {
    for (const path of ['/api/v1/ngos', '/api/v1/opportunities']) {
      const res = await request(app).get(path).query({ sdg: value })
      expect(res.status).toBe(400)
      expect(res.body.fields.sdg).toBe('Unknown goal. Use a goal number from 1 to 17, as in ?sdg=4.')
    }
  })

  it('takes one goal at a time', async () => {
    const res = await request(app).get('/api/v1/opportunities?sdg=4&sdg=5')
    expect(res.status).toBe(400)
  })
})

describe('filling in goals for older data', () => {
  it('gives NGOs and roles without goals their causes’ goals, and leaves their times alone', async () => {
    const then = new Date('2026-01-05T10:00:00Z')
    const orgId = new mongoose.Types.ObjectId()
    await Organization.collection.insertOne({
      _id: orgId,
      name: 'Old Trust',
      slug: 'old-trust',
      legalType: 'trust',
      description: 'From before goals.',
      email: 'old@trust.example',
      phone: '+91 98765 43210',
      city: 'Pune',
      state: 'Maharashtra',
      causes: ['healthcare', 'environment'],
      status: 'active',
      verification: { status: 'verified' },
      createdBy: SAMPLE_CREATOR_ID,
      createdAt: then,
      updatedAt: then,
    })
    const role = (fields) => ({
      _id: new mongoose.Types.ObjectId(),
      title: 'Old role',
      organization: orgId,
      organizationName: 'Old Trust',
      status: 'draft',
      listed: false,
      createdBy: SAMPLE_CREATOR_ID,
      createdAt: then,
      updatedAt: then,
      ...fields,
    })
    const withCause = role({ slug: 'old-role-1', category: 'animal-welfare' })
    const noCause = role({ slug: 'old-role-2', sdgs: [] })
    await Opportunity.collection.insertMany([withCause, noCause])

    expect(await backfillSdgs()).toEqual({ organizations: 1, roles: 2 })

    const org = await Organization.findById(orgId).lean()
    expect(org.sdgs).toEqual([3, 13, 15])
    expect(org.updatedAt).toEqual(then)
    const [first, second] = await Promise.all([Opportunity.findById(withCause._id).lean(), Opportunity.findById(noCause._id).lean()])
    expect(first.sdgs).toEqual([15])
    expect(second.sdgs).toEqual([3, 13, 15])
    expect(first.updatedAt).toEqual(then)

    // Once everything has goals there is nothing left to do.
    expect(await backfillSdgs()).toEqual({ organizations: 0, roles: 0 })
  })
})
