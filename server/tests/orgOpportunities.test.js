// An organization's own roles: the list by status, and pausing, resuming, closing, deleting a
// draft and duplicating (docs/MVP_SPEC.md, 2, 8.5 and N-16).
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { COPY_DEADLINE_DAYS, OPPORTUNITY_ACTIONS, ORG_ROLES_PAGE_SIZE } from '../src/constants/jobOptions.js'
import AuditLog from '../src/models/AuditLog.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { DAY_MS, addRole } from './helpers/roles.js'

useTestDatabase()

const BODY = {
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

let app
let made = 0

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Organization.init(), Membership.init(), Opportunity.init(), AuditLog.init()])
})

/**
 * An NGO with its owner signed in: { client, user, org, base }. base is the roles API path.
 * verified: true gives it the badge, so its open roles are listed.
 */
async function ngo({ verified = true } = {}) {
  made += 1
  const owner = await confirmedAccount(app, { accountType: 'ngo', name: 'Meera Iyer' })
  const created = await owner.client.post('/api/v1/orgs', { ...BODY, name: `Seva Trust ${made}` })
  expect(created.status).toBe(201)
  const org = created.body.organization
  if (verified) await Organization.updateOne({ _id: org.id }, { $set: { 'verification.status': 'verified' } })
  return { ...owner, org, base: `/api/v1/orgs/${org.id}/opportunities` }
}

/** A role of the NGO: open and listed unless `fields` says otherwise. */
function role(owner, fields = {}) {
  made += 1
  return addRole(owner.org.slug, { title: `Reading Buddy ${made}`, ...fields })
}

const publicPage = (slug) => request(app).get(`/api/v1/opportunities/${slug}`)

describe('the list of roles', () => {
  it('shows every role, the latest change first, with counts by status', async () => {
    const owner = await ngo()
    const open = await role(owner)
    const draft = await role(owner, { status: 'draft', listed: false, publishedAt: null })
    const closed = await role(owner, { status: 'closed', listed: false, closedReason: 'filled', closedAt: new Date() })
    await Opportunity.updateOne({ _id: open._id }, { $set: { summary: 'Edited last, so it comes first.' } })

    const res = await owner.client.get(owner.base)
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body.items.map((item) => item.id)).toEqual([String(open._id), String(closed._id), String(draft._id)])
    expect(res.body.counts).toEqual({ draft: 1, in_review: 0, open: 1, paused: 0, closed: 1, all: 3 })
    expect(res.body).toMatchObject({ total: 3, page: 1, pages: 1 })

    const item = res.body.items[0]
    expect(item).toMatchObject({ title: open.title, slug: open.slug, status: 'open', listed: true, type: 'volunteer' })
    expect(item).not.toHaveProperty('applyEmail')
    expect(item).not.toHaveProperty('organization')
  })

  it('filters by status and pages through 20 at a time', async () => {
    const owner = await ngo()
    for (let n = 0; n < ORG_ROLES_PAGE_SIZE + 2; n += 1) await role(owner, { status: 'paused', listed: false })
    await role(owner)

    const first = await owner.client.get(`${owner.base}?status=paused`)
    expect(first.body.items).toHaveLength(ORG_ROLES_PAGE_SIZE)
    expect(first.body).toMatchObject({ total: ORG_ROLES_PAGE_SIZE + 2, page: 1, pages: 2 })
    expect(first.body.items.every((item) => item.status === 'paused')).toBe(true)

    const second = await owner.client.get(`${owner.base}?status=paused&page=2`)
    expect(second.body.items).toHaveLength(2)
    expect(second.body.counts.all).toBe(ORG_ROLES_PAGE_SIZE + 3)

    const unknown = await owner.client.get(`${owner.base}?status=live`)
    expect(unknown.status).toBe(400)
  })

  it('is only for members of the organization (N-16)', async () => {
    const owner = await ngo()
    const theirs = await role(owner)
    const other = await ngo()

    expect((await request(app).get(owner.base)).status).toBe(401)
    expect((await other.client.get(owner.base)).status).toBe(404)
    // A role of another organization is never confirmed to exist.
    const res = await other.client.post(`${other.base}/${theirs._id}/pause`)
    expect(res.status).toBe(404)
    expect((await other.client.post(`${other.base}/not-an-id/pause`)).status).toBe(404)
    expect((await Opportunity.findById(theirs._id)).status).toBe('open')
  })
})

describe('pausing and resuming', () => {
  it('takes an open role out of search, and puts it back', async () => {
    const owner = await ngo()
    const open = await role(owner)

    const paused = await owner.client.post(`${owner.base}/${open._id}/pause`)
    expect(paused.status).toBe(200)
    expect(paused.body.opportunity).toMatchObject({ status: 'paused', listed: false })
    expect(paused.body.opportunity.pausedAt).toBeTruthy()
    expect(paused.body.counts).toMatchObject({ open: 0, paused: 1 })
    expect((await publicPage(open.slug)).status).toBe(404)

    const entry = await AuditLog.findOne({ action: OPPORTUNITY_ACTIONS.pause, 'target.id': open._id }).lean()
    expect(entry).toMatchObject({ actorRole: 'owner', data: { title: open.title, from: 'open', to: 'paused' } })

    const resumed = await owner.client.post(`${owner.base}/${open._id}/resume`)
    expect(resumed.status).toBe(200)
    expect(resumed.body.opportunity).toMatchObject({ status: 'open', listed: true, pausedAt: null })
    expect((await publicPage(open.slug)).status).toBe(200)
  })

  it('refuses moves the rules do not allow', async () => {
    const owner = await ngo()
    const draft = await role(owner, { status: 'draft', listed: false, publishedAt: null })
    const open = await role(owner)

    const pauseDraft = await owner.client.post(`${owner.base}/${draft._id}/pause`)
    expect(pauseDraft.status).toBe(409)
    expect(pauseDraft.body.code).toBe('INVALID_TRANSITION')
    expect((await owner.client.post(`${owner.base}/${open._id}/resume`)).status).toBe(409)
  })

  it('does not reopen a role whose deadline has passed', async () => {
    const owner = await ngo()
    const late = await role(owner, { status: 'paused', listed: false, deadline: new Date(Date.now() - DAY_MS) })

    const res = await owner.client.post(`${owner.base}/${late._id}/resume`)
    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/deadline has passed/)
    expect((await Opportunity.findById(late._id)).status).toBe('paused')
  })

  it('keeps a resumed role out of search while the organization is not verified', async () => {
    const owner = await ngo({ verified: false })
    const paused = await role(owner, { status: 'paused', listed: false })

    const res = await owner.client.post(`${owner.base}/${paused._id}/resume`)
    expect(res.body.opportunity).toMatchObject({ status: 'open', listed: false })
  })
})

describe('closing', () => {
  it('closes an open or paused role with a reason, and its page says it has closed', async () => {
    const owner = await ngo()
    const open = await role(owner)
    const paused = await role(owner, { status: 'paused', listed: false })

    const filled = await owner.client.post(`${owner.base}/${open._id}/close`, { reason: 'filled' })
    expect(filled.status).toBe(200)
    expect(filled.body.opportunity).toMatchObject({ status: 'closed', listed: false, closedReason: 'filled' })
    expect(filled.body.opportunity.closedAt).toBeTruthy()
    const page = await publicPage(open.slug)
    expect(page.status).toBe(200)
    expect(page.body.opportunity.status).toBe('closed')

    const other = await owner.client.post(`${owner.base}/${paused._id}/close`, { reason: 'ngo' })
    expect(other.body.opportunity).toMatchObject({ status: 'closed', closedReason: 'ngo' })
    expect(other.body.counts).toMatchObject({ open: 0, paused: 0, closed: 2 })

    const entry = await AuditLog.findOne({ action: OPPORTUNITY_ACTIONS.close, 'target.id': open._id }).lean()
    expect(entry.data).toMatchObject({ from: 'open', to: 'closed', reason: 'filled' })
  })

  it('needs one of the two reasons, and never closes a role twice', async () => {
    const owner = await ngo()
    const open = await role(owner)

    expect((await owner.client.post(`${owner.base}/${open._id}/close`, {})).status).toBe(400)
    expect((await owner.client.post(`${owner.base}/${open._id}/close`, { reason: 'deadline' })).status).toBe(400)
    expect((await owner.client.post(`${owner.base}/${open._id}/close`, { reason: 'filled' })).status).toBe(200)

    const again = await owner.client.post(`${owner.base}/${open._id}/close`, { reason: 'filled' })
    expect(again.status).toBe(409)
    expect(again.body.message).toBe('This role is closed already.')
    // A closed role never reopens.
    expect((await owner.client.post(`${owner.base}/${open._id}/resume`)).status).toBe(409)
  })

  it('leaves drafts and roles in review alone', async () => {
    const owner = await ngo()
    const draft = await role(owner, { status: 'draft', listed: false, publishedAt: null })
    const review = await role(owner, { status: 'in_review', listed: false, publishedAt: null })

    expect((await owner.client.post(`${owner.base}/${draft._id}/close`, { reason: 'ngo' })).status).toBe(409)
    expect((await owner.client.post(`${owner.base}/${review._id}/close`, { reason: 'ngo' })).status).toBe(409)
  })
})

describe('deleting', () => {
  it('deletes a draft, and only a draft', async () => {
    const owner = await ngo()
    const draft = await role(owner, { status: 'draft', listed: false, publishedAt: null })
    const open = await role(owner)

    const res = await owner.client.delete(`${owner.base}/${draft._id}`)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ deleted: true, counts: { draft: 0, open: 1, all: 1 } })
    expect(await Opportunity.exists({ _id: draft._id })).toBeNull()
    expect(await AuditLog.exists({ action: OPPORTUNITY_ACTIONS.delete, 'target.id': draft._id })).toBeTruthy()

    const refused = await owner.client.delete(`${owner.base}/${open._id}`)
    expect(refused.status).toBe(409)
    expect(refused.body.message).toMatch(/Only a draft/)
    expect(await Opportunity.exists({ _id: open._id })).toBeTruthy()
  })
})

describe('duplicating', () => {
  it('makes a draft with the same content, a new address and a deadline still ahead', async () => {
    const owner = await ngo()
    const closed = await role(owner, {
      type: 'job',
      commitment: 'full-time',
      mode: 'on-site',
      location: { city: 'Pune', state: 'Maharashtra' },
      pay: { min: 20000, max: 25000, period: 'month' },
      skills: ['Teaching'],
      requiresCv: true,
      status: 'closed',
      listed: false,
      closedReason: 'filled',
      closedAt: new Date(),
      deadline: new Date(Date.now() - 5 * DAY_MS),
    })

    const res = await owner.client.post(`${owner.base}/${closed._id}/duplicate`)
    expect(res.status).toBe(201)
    expect(res.body.opportunity).toMatchObject({ title: closed.title, status: 'draft', listed: false, publishedAt: null, closedReason: null })
    expect(res.body.opportunity.slug).not.toBe(closed.slug)
    expect(res.body.counts).toMatchObject({ draft: 1, closed: 1, all: 2 })

    const copy = await Opportunity.findById(res.body.opportunity.id).lean()
    expect(copy).toMatchObject({
      summary: closed.summary,
      pay: { min: 20000, max: 25000, period: 'month' },
      location: { city: 'Pune', state: 'Maharashtra' },
      skills: ['Teaching'],
      requiresCv: true,
      applyEmail: closed.applyEmail,
      organizationName: closed.organizationName,
    })
    expect(String(copy.createdBy)).toBe(String(owner.user._id))
    const daysAhead = (copy.deadline.getTime() - Date.now()) / DAY_MS
    expect(daysAhead).toBeGreaterThan(COPY_DEADLINE_DAYS - 1)
    expect(daysAhead).toBeLessThanOrEqual(COPY_DEADLINE_DAYS)
    expect(await AuditLog.exists({ action: OPPORTUNITY_ACTIONS.duplicate, 'target.id': copy._id })).toBeTruthy()

    // The copy is a draft, so the public never sees it.
    expect((await publicPage(copy.slug)).status).toBe(404)
  })

  it('keeps a deadline that is still ahead', async () => {
    const owner = await ngo()
    const open = await role(owner)

    const res = await owner.client.post(`${owner.base}/${open._id}/duplicate`)
    expect(new Date(res.body.opportunity.deadline).getTime()).toBe(open.deadline.getTime())
  })
})

describe('who may manage roles', () => {
  it('lets a recruiter do it too', async () => {
    const owner = await ngo()
    const open = await role(owner)
    const recruiter = await confirmedAccount(app, { accountType: 'ngo', name: 'Ravi Kumar' })
    await Membership.create({ organization: owner.org.id, user: recruiter.user._id, role: 'recruiter' })

    const res = await recruiter.client.post(`${owner.base}/${open._id}/pause`)
    expect(res.status).toBe(200)
    const entry = await AuditLog.findOne({ action: OPPORTUNITY_ACTIONS.pause, 'target.id': open._id }).lean()
    expect(entry.actorRole).toBe('recruiter')
  })

  it('only lets a suspended organization read its roles', async () => {
    const owner = await ngo()
    const open = await role(owner)
    await Organization.updateOne({ _id: owner.org.id }, { $set: { status: 'suspended' } })

    expect((await owner.client.get(owner.base)).status).toBe(200)
    const res = await owner.client.post(`${owner.base}/${open._id}/pause`)
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('ORGANIZATION_NOT_ACTIVE')
  })
})
