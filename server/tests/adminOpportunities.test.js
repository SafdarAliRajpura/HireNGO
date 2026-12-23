// The scam checks on publishing and editing a role, and the staff review of the roles they hold
// back (docs/MVP_SPEC.md, 6.6, C4, 8.9, N-06, A-02 and A-08).
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { OPPORTUNITY_ACTIONS } from '../src/constants/jobOptions.js'
import AuditLog from '../src/models/AuditLog.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { getOutbox } from '../src/services/mailer.js'
import { istDateOf } from '../src/utils/istDate.js'
import { confirmedAccount, createAuthApp, lastEmailTo } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { DAY_MS } from './helpers/roles.js'

useTestDatabase()

const ADMIN = '/api/v1/admin/opportunities'
const NOTE = 'Roles cannot ask for a registration fee.\n\n\nTake out the fee and publish again.'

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

// A paid role with everything it needs to go live, and nothing the scam checks match.
const READY = {
  title: 'Programme Coordinator',
  type: 'job',
  category: 'education',
  summary: 'Run three evening learning centres in Pune.',
  description: ['We teach first-generation learners after school.'],
  responsibilities: ['Plan the weekly lessons'],
  mode: 'on-site',
  location: { city: 'Pune', state: 'Maharashtra' },
  commitment: 'full-time',
  openings: 2,
  deadline: istDateOf(new Date(Date.now() + 30 * DAY_MS)),
  pay: { min: 25000, max: 32000, period: 'month' },
  applyEmail: 'jobs@sevashiksha.org',
}

let app
let made = 0

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Organization.init(), Membership.init(), Opportunity.init(), AuditLog.init()])
})

/** A signed-in staff account in the given role: { client, user }. */
async function staffAccount(staffRole = 'moderator') {
  const account = await confirmedAccount(app, { accountType: 'talent', name: 'Kabir Shah' })
  await mongoose.connection.db.collection('users').updateOne({ _id: account.user._id }, { $set: { accountType: 'staff', staffRole } })
  return account
}

/** A verified NGO with its owner signed in: { client, user, org, base }. */
async function ngo() {
  made += 1
  const owner = await confirmedAccount(app, { accountType: 'ngo', name: 'Meera Iyer' })
  const created = await owner.client.post('/api/v1/orgs', { ...ORG_BODY, name: `Seva Trust ${made}` })
  expect(created.status).toBe(201)
  const org = created.body.organization
  await Organization.updateOne({ _id: org.id }, { $set: { 'verification.status': 'verified' } })
  return { ...owner, org, base: `/api/v1/orgs/${org.id}/opportunities` }
}

/** Writes a role with READY plus `fields` and publishes it: the publish response. */
async function publish(owner, fields = {}) {
  const created = await owner.client.post(owner.base, { ...READY, ...fields })
  expect(created.status).toBe(201)
  return owner.client.post(`${owner.base}/${created.body.opportunity.id}/publish`)
}

/** A role the scam checks held back: { owner, id, slug }. */
async function heldRole(fields = { description: ['A registration fee of ₹500 applies.'] }) {
  const owner = await ngo()
  const res = await publish(owner, fields)
  expect(res.status).toBe(200)
  expect(res.body.opportunity.status).toBe('in_review')
  return { owner, id: res.body.opportunity.id, slug: res.body.opportunity.slug }
}

const auditFor = (id, action) => AuditLog.find({ 'target.id': id, action }).lean()

describe('publishing a role the scam checks match (N-06)', () => {
  it('sends it to review instead of search, and keeps what matched from the NGO', async () => {
    const owner = await ngo()
    const res = await publish(owner, {
      description: ['We teach after school.', 'A registration fee of ₹500 applies.'],
      benefits: ['Call 98765 43210 to know more'],
    })

    expect(res.status).toBe(200)
    const row = res.body.opportunity
    expect(row).toMatchObject({ status: 'in_review', listed: false, publishedAt: null, review: null })
    expect(row).not.toHaveProperty('flags')
    expect(res.body.counts).toMatchObject({ in_review: 1, open: 0 })
    expect((await request(app).get(`/api/v1/opportunities/${row.slug}`)).status).toBe(404)

    const role = await Opportunity.findById(row.id).lean()
    expect(role.review).toMatchObject({ from: 'draft', decision: null })
    expect(role.review.flags).toEqual([
      { rule: 'fee', field: 'description.1', match: 'registration fee' },
      { rule: 'contact', field: 'benefits.0', match: '98765 43210' },
    ])
    const [entry] = await auditFor(row.id, OPPORTUNITY_ACTIONS.publish)
    expect(entry.data).toMatchObject({ from: 'draft', to: 'in_review', flags: ['fee', 'contact'] })

    // The NGO cannot change it while it waits.
    const edit = await owner.client.patch(`${owner.base}/${row.id}`, { summary: 'Changed' })
    expect(edit.status).toBe(409)
  })

  it('holds back unusual pay, and opens a role with nothing to check', async () => {
    const owner = await ngo()
    const low = await publish(owner, { title: 'Field Assistant', pay: { min: 3000, period: 'month' } })
    expect(low.body.opportunity.status).toBe('in_review')

    const clean = await publish(owner, { title: 'Centre Lead' })
    expect(clean.body.opportunity).toMatchObject({ status: 'open', listed: true })
  })
})

describe('editing a live role (6.6)', () => {
  it('sends it to review when the edit adds something the checks match', async () => {
    const owner = await ngo()
    const { id } = (await publish(owner)).body.opportunity
    const res = await owner.client.patch(`${owner.base}/${id}`, { summary: 'Run our centres. WhatsApp 98765 43210.' })

    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({ status: 'in_review', listed: false })
    const role = await Opportunity.findById(id).lean()
    expect(role.review).toMatchObject({ from: 'open', flags: [{ rule: 'contact', field: 'summary', match: '98765 43210' }] })
    const [entry] = await auditFor(id, OPPORTUNITY_ACTIONS.edit)
    expect(entry.data).toMatchObject({ fields: ['summary'], from: 'open', to: 'in_review', flags: ['contact'] })
  })

  it('leaves it live when the edit adds nothing new to check', async () => {
    const owner = await ngo()
    const { id } = (await publish(owner)).body.opportunity
    // Pay a moderator let through stays let through.
    await Opportunity.updateOne({ _id: id }, { $set: { pay: { min: 3000, period: 'month' } } })
    const res = await owner.client.patch(`${owner.base}/${id}`, { summary: 'Run our two evening centres in Pune.' })
    expect(res.body.opportunity).toMatchObject({ status: 'open', listed: true })
  })
})

describe('who can use the review', () => {
  it('asks a visitor to sign in, and answers 404 to anyone who is not staff (A-02)', async () => {
    const { id } = await heldRole()
    expect((await request(app).get(ADMIN)).status).toBe(401)
    for (const accountType of ['talent', 'ngo']) {
      const { client } = await confirmedAccount(app, { accountType })
      for (const res of [await client.get(ADMIN), await client.get(`${ADMIN}/${id}`), await client.post(`${ADMIN}/${id}/approve`)]) {
        expect(res.status).toBe(404)
      }
    }
  })

  it('lets support staff read but not decide (A-08)', async () => {
    const { id } = await heldRole()
    const { client } = await staffAccount('support')
    expect((await client.get(ADMIN)).status).toBe(200)
    const view = await client.get(`${ADMIN}/${id}`)
    expect(view.body.canDecide).toBe(false)
    for (const res of [
      await client.post(`${ADMIN}/${id}/approve`),
      await client.post(`${ADMIN}/${id}/reject`, { reason: 'fee', note: NOTE }),
      await client.post(`${ADMIN}/${id}/remove`, { reason: 'fee', note: NOTE }),
    ]) {
      expect(res.status).toBe(403)
      expect(res.body.code).toBe('FORBIDDEN')
    }
  })
})

describe('the queues', () => {
  it('lists waiting roles oldest first with the rules they matched, and the size of each queue', async () => {
    const first = await heldRole()
    const second = await heldRole({ summary: 'Pay at seva@okaxis' })
    const { client } = await staffAccount()

    const res = await client.get(ADMIN)
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    const ids = res.body.items.map((item) => item.id)
    expect(ids.indexOf(first.id)).toBeLessThan(ids.indexOf(second.id))
    const item = res.body.items.find((candidate) => candidate.id === second.id)
    expect(item).toMatchObject({ status: 'in_review', from: 'draft', rules: ['payment-id'], decision: null })
    expect(item.organization.name).toMatch(/^Seva Trust/)
    expect(res.body.counts.waiting).toBeGreaterThanOrEqual(2)
    expect(Object.keys(res.body.counts)).toEqual(['waiting', 'approved', 'rejected', 'removed'])

    const unknown = await client.get(`${ADMIN}?queue=pending`)
    expect(unknown.status).toBe(400)
  })

  it('shows the role, what matched, its organization, author and history', async () => {
    const { id } = await heldRole()
    const { client } = await staffAccount()
    const res = await client.get(`${ADMIN}/${id}`)

    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({ id, title: 'Programme Coordinator', status: 'in_review', deadline: READY.deadline })
    expect(res.body.review).toMatchObject({ from: 'draft', flags: [{ rule: 'fee', field: 'description.0', match: 'registration fee' }] })
    expect(res.body.organization).toMatchObject({ verification: 'verified', email: 'contact@sevashiksha.org' })
    expect(res.body.author).toMatchObject({ name: 'Meera Iyer' })
    expect(res.body.history.map((entry) => entry.action)).toEqual(['publish', 'create'])
    expect(res.body.canDecide).toBe(true)

    expect((await client.get(`${ADMIN}/not-an-id`)).status).toBe(404)
    expect((await client.get(`${ADMIN}/${new mongoose.Types.ObjectId()}`)).status).toBe(404)
  })
})

describe('approving', () => {
  it('opens the role, lists it and tells the team', async () => {
    const { owner, id, slug } = await heldRole()
    const moderator = await staffAccount()
    const res = await moderator.client.post(`${ADMIN}/${id}/approve`)

    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({ status: 'open', listed: true })
    expect(res.body.review).toMatchObject({ decision: 'approved', decidedBy: 'Kabir Shah' })
    expect(res.body.opportunity.publishedAt).not.toBeNull()
    expect((await request(app).get(`/api/v1/opportunities/${slug}`)).status).toBe(200)

    const [entry] = await auditFor(id, OPPORTUNITY_ACTIONS.approve)
    expect(entry).toMatchObject({ actorRole: 'moderator' })
    expect(entry.data).toMatchObject({ from: 'in_review', to: 'open', flags: ['fee'] })
    expect(String(entry.data.organization)).toBe(owner.org.id)
    expect(lastEmailTo(owner.user.email).subject).toBe('Programme Coordinator is live on HireNGO')

    const again = await moderator.client.post(`${ADMIN}/${id}/approve`)
    expect(again.status).toBe(409)
    expect(again.body.code).toBe('ROLE_CHANGED')
  })

  it('returns a paused role whose edit was checked to paused', async () => {
    const owner = await ngo()
    const { id } = (await publish(owner)).body.opportunity
    await owner.client.post(`${owner.base}/${id}/pause`)
    await owner.client.patch(`${owner.base}/${id}`, { summary: 'Pay the kit fee before you start.' })
    const { client } = await staffAccount()

    const res = await client.post(`${ADMIN}/${id}/approve`)
    expect(res.body.opportunity).toMatchObject({ status: 'paused', listed: false })
  })

  it('keeps the role out of search when its organization is no longer verified', async () => {
    const { owner, id } = await heldRole()
    await Organization.updateOne({ _id: owner.org.id }, { $set: { 'verification.status': 'rejected' } })
    const { client } = await staffAccount()
    const res = await client.post(`${ADMIN}/${id}/approve`)
    expect(res.body.opportunity).toMatchObject({ status: 'open', listed: false })
  })
})

describe('sending back', () => {
  it('needs a reason and a note', async () => {
    const { id } = await heldRole()
    const { client } = await staffAccount()
    const res = await client.post(`${ADMIN}/${id}/reject`, { note: '  ' })
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fields).sort()).toEqual(['note', 'reason'])
  })

  it('returns the role to the drafts with the reason and note the NGO sees', async () => {
    const { owner, id } = await heldRole()
    const { client } = await staffAccount()
    const res = await client.post(`${ADMIN}/${id}/reject`, { reason: 'fee', note: NOTE })

    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({ status: 'draft', listed: false })
    const tidied = 'Roles cannot ask for a registration fee.\n\nTake out the fee and publish again.'
    expect(res.body.review).toMatchObject({ decision: 'rejected', reasonCode: 'fee', note: tidied })

    const mine = await owner.client.get(`${owner.base}/${id}`)
    expect(mine.body.opportunity.review).toMatchObject({ decision: 'rejected', reasonCode: 'fee', note: tidied })
    const list = await owner.client.get(owner.base)
    expect(list.body.items[0].review).toMatchObject({ decision: 'rejected', reasonCode: 'fee' })

    const email = lastEmailTo(owner.user.email)
    expect(email.subject).toBe('Programme Coordinator needs a change before it goes live')
    expect(email.text).toContain('It asks applicants for money.')
    expect(email.text).toContain(`/org/opportunities/${id}/edit`)

    const [entry] = await auditFor(id, OPPORTUNITY_ACTIONS.reject)
    expect(entry.data).toMatchObject({ from: 'in_review', to: 'draft', reason: 'fee', note: tidied })
  })

  it('sends the organization’s next roles to review for 30 days (repeat)', async () => {
    const { owner, id } = await heldRole()
    const { client } = await staffAccount()
    await client.post(`${ADMIN}/${id}/reject`, { reason: 'fee', note: NOTE })

    const next = await publish(owner, { title: 'Centre Lead' })
    expect(next.body.opportunity.status).toBe('in_review')
    const role = await Opportunity.findById(next.body.opportunity.id).lean()
    expect(role.review.flags).toEqual([{ rule: 'repeat', field: null, match: null }])

    // Fixed and published again, the sent-back role keeps its address.
    const fixed = await owner.client.patch(`${owner.base}/${id}`, { description: ['We teach after school.'] })
    expect(fixed.status).toBe(200)
    const before = await Opportunity.findById(id).lean()
    const again = await owner.client.post(`${owner.base}/${id}/publish`)
    expect(again.body.opportunity).toMatchObject({ status: 'in_review', slug: before.slug })
  })
})

describe('removing', () => {
  it('closes a live role as removed and takes its page down', async () => {
    const owner = await ngo()
    const { id, slug } = (await publish(owner)).body.opportunity
    const { client } = await staffAccount()

    const res = await client.post(`${ADMIN}/${id}/remove`, { reason: 'unclear', note: 'This is not a real opening.' })
    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({ status: 'closed', closedReason: 'removed', listed: false })
    expect(res.body.review).toMatchObject({ decision: 'removed', from: 'open', flags: [] })
    expect((await request(app).get(`/api/v1/opportunities/${slug}`)).status).toBe(404)

    const list = await owner.client.get(owner.base)
    expect(list.body.items[0].review).toMatchObject({ decision: 'removed', reasonCode: 'unclear', note: 'This is not a real opening.' })
    expect(lastEmailTo(owner.user.email).subject).toBe('Programme Coordinator was removed from HireNGO')

    const queue = await client.get(`${ADMIN}?queue=removed`)
    expect(queue.body.items.map((item) => item.id)).toContain(id)
  })

  it('keeps the moderator’s reason apart from an NGO’s reason for closing, in the history', async () => {
    const { client } = await staffAccount()
    const owner = await ngo()
    const closed = (await publish(owner)).body.opportunity
    expect((await owner.client.post(`${owner.base}/${closed.id}/close`, { reason: 'filled' })).status).toBe(200)
    const removed = (await publish(owner)).body.opportunity
    await client.post(`${ADMIN}/${removed.id}/remove`, { reason: 'fee', note: 'It asks for a fee.' })

    const entryOf = async (id, action) =>
      (await client.get(`${ADMIN}/${id}`)).body.history.find((entry) => entry.action === action)
    expect(await entryOf(closed.id, 'close')).toMatchObject({ closedReason: 'filled', reasonCode: null, by: 'Meera Iyer' })
    expect(await entryOf(removed.id, 'remove')).toMatchObject({ reasonCode: 'fee', closedReason: null, note: 'It asks for a fee.' })
    expect(await entryOf(removed.id, 'publish')).toMatchObject({ reasonCode: null, closedReason: null })
  })

  it('refuses a draft or a closed role', async () => {
    const owner = await ngo()
    const created = await owner.client.post(owner.base, { title: 'Tutor' })
    const { client } = await staffAccount()
    const res = await client.post(`${ADMIN}/${created.body.opportunity.id}/remove`, { reason: 'other', note: 'Not now.' })
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('ROLE_CHANGED')
  })

  it('emails the role’s author as well as the owner', async () => {
    const owner = await ngo()
    const recruiter = await confirmedAccount(app, { accountType: 'ngo', name: 'Ravi Kumar' })
    await Membership.create({ organization: owner.org.id, user: recruiter.user._id, role: 'recruiter' })
    const created = await recruiter.client.post(owner.base, { ...READY, summary: 'Email ravi@gmail.com to apply.' })
    const published = await recruiter.client.post(`${owner.base}/${created.body.opportunity.id}/publish`)
    expect(published.body.opportunity.status).toBe('in_review')
    const { client } = await staffAccount()
    const sent = getOutbox().length

    await client.post(`${ADMIN}/${created.body.opportunity.id}/remove`, { reason: 'contact', note: 'Contact goes through HireNGO.' })
    const recipients = getOutbox()
      .slice(sent)
      .map((email) => email.to)
    expect(recipients.sort()).toEqual([owner.user.email, recruiter.user.email].sort())
  })
})
