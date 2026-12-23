// Writing a role: drafts that save half written, publishing, and editing a live role
// (docs/MVP_SPEC.md, B6, 7.6 and N-04 to N-07).
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { OPPORTUNITY_ACTIONS } from '../src/constants/jobOptions.js'
import AuditLog from '../src/models/AuditLog.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { istDateOf } from '../src/utils/istDate.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { DAY_MS, addRole } from './helpers/roles.js'

useTestDatabase()

const ORG_BODY = {
  name: 'Seva Shiksha Trust',
  legalType: 'trust',
  description: 'We run evening learning centres for first-generation learners in Pune.',
  website: 'https://sevashiksha.org',
  email: 'contact@sevashiksha.org',
  phone: '+91 98765 43210',
  city: 'Pune',
  state: 'Maharashtra',
  causes: ['education'],
}

/** The day in India this many days from now, as the wizard sends it. */
const daysAhead = (days) => istDateOf(new Date(Date.now() + days * DAY_MS))

// A paid role with everything it needs to go live.
const READY = {
  title: 'Programme Coordinator',
  type: 'job',
  category: 'education',
  summary: 'Run three evening learning centres in Pune.',
  description: ['We teach first-generation learners after school.'],
  responsibilities: ['Plan the weekly lessons', 'Train the volunteer tutors'],
  requirements: ['Two years in a classroom'],
  skills: ['Teaching', 'Planning'],
  benefits: ['Health cover'],
  mode: 'on-site',
  location: { city: 'Pune', state: 'Maharashtra' },
  commitment: 'full-time',
  hoursPerWeek: 40,
  openings: 2,
  deadline: daysAhead(30),
  pay: { min: 25000, max: 32000, period: 'month' },
  requiresCv: true,
  applyEmail: 'jobs@sevashiksha.org',
  questions: [
    { id: 'q-abc12', kind: 'yesno', prompt: 'Can you work evenings?', required: true, preferred: 'yes' },
    { id: 'q-abc13', kind: 'choice', prompt: 'Which language do you teach in?', options: ['Marathi', 'Hindi'], preferred: 'Marathi' },
  ],
}

let app
let made = 0

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Organization.init(), Membership.init(), Opportunity.init(), AuditLog.init()])
})

/** An NGO with its owner signed in: { client, user, org, base }. verified gives it the badge. */
async function ngo({ verified = true } = {}) {
  made += 1
  const owner = await confirmedAccount(app, { accountType: 'ngo', name: 'Meera Iyer' })
  const created = await owner.client.post('/api/v1/orgs', { ...ORG_BODY, name: `Seva Trust ${made}` })
  expect(created.status).toBe(201)
  const org = created.body.organization
  if (verified) await Organization.updateOne({ _id: org.id }, { $set: { 'verification.status': 'verified' } })
  return { ...owner, org, base: `/api/v1/orgs/${org.id}/opportunities` }
}

/** A draft started with `fields` and then saved with `more`: its id. */
async function draft(owner, fields = READY) {
  const res = await owner.client.post(owner.base, fields)
  expect(res.status).toBe(201)
  return res.body.opportunity.id
}

const auditFor = (id, action) => AuditLog.find({ 'target.id': id, action }).lean()

describe('starting a draft', () => {
  it('needs only a title, and is private until it is published', async () => {
    const owner = await ngo()
    const res = await owner.client.post(owner.base, { title: '  Reading   Buddy ' })

    expect(res.status).toBe(201)
    expect(res.headers['cache-control']).toBe('no-store')
    const role = res.body.opportunity
    expect(role).toMatchObject({ title: 'Reading Buddy', status: 'draft', listed: false, publishedAt: null, deadline: null })
    expect(role.slug).toBe(`reading-buddy-${owner.org.slug}`)
    expect(role).toMatchObject({ responsibilities: [], questions: [], pay: null, location: null, openings: 1 })

    const [entry] = await auditFor(role.id, OPPORTUNITY_ACTIONS.create)
    expect(entry.data).toMatchObject({ title: 'Reading Buddy' })
    expect((await request(app).get(`/api/v1/opportunities/${role.slug}`)).status).toBe(404)
  })

  it('refuses a draft with no title or with unknown fields', async () => {
    const owner = await ngo()
    const untitled = await owner.client.post(owner.base, { summary: 'No title yet' })
    expect(untitled.status).toBe(400)
    expect(untitled.body.fields).toEqual({ title: 'Give the role a title.' })

    const unknown = await owner.client.post(owner.base, { title: 'Tutor', status: 'open' })
    expect(unknown.status).toBe(400)
    expect(unknown.body.fields).toHaveProperty('status')
  })
})

describe('saving a draft', () => {
  it('keeps whatever is written so far, tidied, without an audit entry', async () => {
    const owner = await ngo()
    const id = await draft(owner, { title: 'Tutor' })

    const res = await owner.client.patch(`${owner.base}/${id}`, {
      type: 'job',
      summary: ' Teach   maths ',
      responsibilities: ['Plan lessons', ' plan LESSONS ', '', 'Mark homework'],
      location: { city: 'Pune', state: null },
      pay: { min: null, max: 30000, period: 'month' },
      applyEmail: 'Meera@',
      deadline: daysAhead(20),
      category: null,
    })
    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({
      type: 'job',
      summary: 'Teach maths',
      responsibilities: ['Plan lessons', 'Mark homework'],
      location: { city: 'Pune' },
      pay: { max: 30000, period: 'month' },
      applyEmail: 'meera@',
      deadline: daysAhead(20),
      category: null,
    })

    const again = await owner.client.get(`${owner.base}/${id}`)
    expect(again.body.opportunity).toEqual(res.body.opportunity)
    expect(await AuditLog.countDocuments({ 'target.id': id, action: OPPORTUNITY_ACTIONS.edit })).toBe(0)
  })

  it('clears a place or pay with nothing in it', async () => {
    const owner = await ngo()
    const id = await draft(owner)
    const res = await owner.client.patch(`${owner.base}/${id}`, {
      type: 'volunteer',
      mode: 'remote',
      location: { city: '', state: null },
      pay: { min: null, max: null, period: 'month' },
    })
    expect(res.body.opportunity).toMatchObject({ location: null, pay: null })
    const stored = await Opportunity.findById(id).lean()
    expect(stored).not.toHaveProperty('location')
    expect(stored).not.toHaveProperty('pay')
  })

  it('still keeps each field to its size', async () => {
    const owner = await ngo()
    const id = await draft(owner, { title: 'Tutor' })
    const res = await owner.client.patch(`${owner.base}/${id}`, {
      hoursPerWeek: 61,
      openings: 0,
      skills: Array.from({ length: 16 }, (_, n) => `Skill ${n}`),
      summary: 'x'.repeat(241),
      responsibilities: ['x'.repeat(1001)],
      deadline: '2027-02-30',
    })
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fields).sort()).toEqual(
      ['deadline', 'hoursPerWeek', 'openings', 'responsibilities.0', 'skills', 'summary'].sort(),
    )
  })

  it('keeps screening questions tidy: no stray choices or answers', async () => {
    const owner = await ngo()
    const id = await draft(owner, { title: 'Tutor' })
    const res = await owner.client.patch(`${owner.base}/${id}`, {
      questions: [
        { id: 'q-aaaa1', kind: 'text', prompt: 'Why us?', options: ['x'], preferred: 'x' },
        { id: 'q-aaaa2', kind: 'yesno', prompt: 'Can you travel?', preferred: 'maybe' },
        { id: 'q-aaaa3', kind: 'choice', prompt: 'Shift?', options: ['Morning', 'morning', 'Evening'], preferred: 'Night' },
      ],
    })
    expect(res.status).toBe(200)
    expect(res.body.opportunity.questions).toEqual([
      { id: 'q-aaaa1', kind: 'text', prompt: 'Why us?', options: [], required: false, preferred: null },
      { id: 'q-aaaa2', kind: 'yesno', prompt: 'Can you travel?', options: [], required: false, preferred: null },
      { id: 'q-aaaa3', kind: 'choice', prompt: 'Shift?', options: ['Morning', 'Evening'], required: false, preferred: null },
    ])

    const tooMany = await owner.client.patch(`${owner.base}/${id}`, {
      questions: Array.from({ length: 6 }, (_, n) => ({ id: `q-bbbb${n}`, kind: 'text', prompt: 'Why?' })),
    })
    expect(tooMany.body.fields).toEqual({ questions: 'Ask up to 5 questions.' })
  })
})

describe('publishing', () => {
  it('puts a complete role live at an address made from its title (N-05)', async () => {
    const owner = await ngo()
    const id = await draft(owner, { ...READY, title: 'Coordinator draft' })
    await owner.client.patch(`${owner.base}/${id}`, { title: 'Programme Coordinator' })

    const res = await owner.client.post(`${owner.base}/${id}/publish`)
    expect(res.status).toBe(200)
    const slug = `programme-coordinator-${owner.org.slug}`
    expect(res.body.opportunity).toMatchObject({ status: 'open', listed: true, slug })
    expect(res.body.opportunity.publishedAt).not.toBeNull()
    expect(res.body.counts).toMatchObject({ draft: 0, open: 1 })

    const page = await request(app).get(`/api/v1/opportunities/${slug}`)
    expect(page.status).toBe(200)
    expect(page.body.opportunity).toMatchObject({ title: 'Programme Coordinator', applyEmail: 'jobs@sevashiksha.org' })
    expect(page.body.opportunity).not.toHaveProperty('questions')
    const list = await request(app).get('/api/v1/opportunities')
    expect(list.body.items.map((item) => item.slug)).toContain(slug)

    const [entry] = await auditFor(id, OPPORTUNITY_ACTIONS.publish)
    expect(entry.data).toMatchObject({ from: 'draft', to: 'open' })
  })

  it('keeps the draft when the organization is not verified yet (N-04)', async () => {
    const owner = await ngo({ verified: false })
    const id = await draft(owner)
    const res = await owner.client.post(`${owner.base}/${id}/publish`)
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('ORG_NOT_VERIFIED')
    expect((await Opportunity.findById(id).lean()).status).toBe('draft')
  })

  it('names everything a half-written role still needs (N-07)', async () => {
    const owner = await ngo()
    const id = await draft(owner, { title: 'Tutor', mode: 'hybrid', applyEmail: 'meera@', questions: [{ id: 'q-cccc1', kind: 'choice', prompt: '', options: ['Only one'] }] })
    const res = await owner.client.post(`${owner.base}/${id}/publish`)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(Object.keys(res.body.fields).sort()).toEqual(
      [
        'applyEmail',
        'category',
        'commitment',
        'deadline',
        'location.city',
        'location.state',
        'questions.0.options',
        'questions.0.prompt',
        'responsibilities',
        'summary',
        'type',
      ].sort(),
    )
    expect((await Opportunity.findById(id).lean()).status).toBe('draft')
  })

  it('needs a closing date 1 to 90 days ahead', async () => {
    const owner = await ngo()
    for (const [days, ok] of [
      [0, false],
      [1, true],
      [90, true],
      [91, false],
    ]) {
      const id = await draft(owner, { ...READY, title: `Coordinator ${days}`, deadline: daysAhead(days) })
      const res = await owner.client.post(`${owner.base}/${id}/publish`)
      expect(res.status, `${days} days ahead`).toBe(ok ? 200 : 400)
      if (!ok) expect(res.body.fields).toEqual({ deadline: 'The closing date must be 1 to 90 days from today.' })
    }
  })

  it('checks pay: paid roles need it, in order; volunteer roles have none', async () => {
    const owner = await ngo()
    const cases = [
      [{ pay: null }, { 'pay.min': 'Enter the pay, in rupees.' }],
      [{ pay: { min: 0, max: null, period: 'month' } }, { 'pay.min': 'Pay must be more than ₹0. For an unpaid role, choose volunteer.' }],
      [{ pay: { min: 30000, max: 20000, period: 'month' } }, { 'pay.max': 'The top of the range cannot be less than the bottom.' }],
      [{ type: 'volunteer' }, { pay: 'A volunteer role has no pay.' }],
    ]
    for (const [change, fields] of cases) {
      const id = await draft(owner, { ...READY, ...change })
      const res = await owner.client.post(`${owner.base}/${id}/publish`)
      expect(res.body.fields).toEqual(fields)
    }
  })

  it('publishes a remote volunteer role with no place or pay', async () => {
    const owner = await ngo()
    const id = await draft(owner, { ...READY, type: 'volunteer', mode: 'remote', location: null, pay: null, questions: [] })
    expect((await owner.client.post(`${owner.base}/${id}/publish`)).status).toBe(200)
  })

  it('publishes only drafts', async () => {
    const owner = await ngo()
    const open = await addRole(owner.org.slug)
    const res = await owner.client.post(`${owner.base}/${open._id}/publish`)
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('INVALID_TRANSITION')
  })
})

describe('editing a published role', () => {
  it('saves changes that keep it ready, audited, at the same address', async () => {
    const owner = await ngo()
    const id = await draft(owner)
    const published = await owner.client.post(`${owner.base}/${id}/publish`)
    const { slug } = published.body.opportunity

    const res = await owner.client.patch(`${owner.base}/${id}`, { ...READY, title: 'Senior Programme Coordinator', openings: 3 })
    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({ title: 'Senior Programme Coordinator', openings: 3, slug, status: 'open' })

    const [entry] = await auditFor(id, OPPORTUNITY_ACTIONS.edit)
    expect(entry.data).toEqual({ title: 'Senior Programme Coordinator', fields: ['title', 'openings'] })

    const page = await request(app).get(`/api/v1/opportunities/${slug}`)
    expect(page.body.opportunity.title).toBe('Senior Programme Coordinator')
  })

  it('refuses a change that would leave it unready, and keeps it as it was', async () => {
    const owner = await ngo()
    const id = await draft(owner)
    await owner.client.post(`${owner.base}/${id}/publish`)

    const res = await owner.client.patch(`${owner.base}/${id}`, { summary: '', responsibilities: [], deadline: daysAhead(120) })
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fields).sort()).toEqual(['deadline', 'responsibilities', 'summary'])
    expect((await Opportunity.findById(id).lean()).summary).toBe(READY.summary)
  })

  it('leaves a closing date that is near alone unless it is moved', async () => {
    const owner = await ngo()
    const near = await addRole(owner.org.slug, { deadline: new Date(Date.now() + 60 * 60 * 1000), responsibilities: ['Read with children'] })
    const res = await owner.client.patch(`${owner.base}/${near._id}`, { summary: 'Read stories with children.' })
    expect(res.status).toBe(200)
  })

  it('cannot change a closed role', async () => {
    const owner = await ngo()
    const closed = await addRole(owner.org.slug, { status: 'closed', listed: false, closedReason: 'filled', closedAt: new Date() })
    const res = await owner.client.patch(`${owner.base}/${closed._id}`, { summary: 'Too late.' })
    expect(res.status).toBe(409)
    expect(res.body.message).toBe('A closed role cannot be changed. Duplicate it to post it again.')
  })
})

describe('another organization’s roles', () => {
  it('cannot be read, changed or published (N-16)', async () => {
    const owner = await ngo()
    const stranger = await ngo()
    const id = await draft(owner)
    const path = `${stranger.base}/${id}`
    expect((await stranger.client.get(path)).status).toBe(404)
    expect((await stranger.client.patch(path, { title: 'Mine now' })).status).toBe(404)
    expect((await stranger.client.post(`${path}/publish`)).status).toBe(404)
    expect((await request(app).get(`${owner.base}/${id}`)).status).toBe(401)
  })
})

describe('duplicating', () => {
  it('copies the screening questions, and gives an undated draft a closing date', async () => {
    const owner = await ngo()
    const id = await draft(owner, { title: 'Tutor', questions: READY.questions })
    const res = await owner.client.post(`${owner.base}/${id}/duplicate`)
    expect(res.status).toBe(201)
    const copy = await owner.client.get(`${owner.base}/${res.body.opportunity.id}`)
    expect(copy.body.opportunity.questions).toHaveLength(2)
    expect(copy.body.opportunity.deadline).toBe(daysAhead(30))
  })
})
