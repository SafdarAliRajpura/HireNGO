// Closing roles at their deadline: the hourly job (docs/MVP_SPEC.md, the status table in section 2
// and N-15).
import request from 'supertest'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { OPPORTUNITY_ACTIONS } from '../src/constants/jobOptions.js'
import AuditLog from '../src/models/AuditLog.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { getOutbox } from '../src/services/mailer.js'
import { closeExpiredRoles, startRoleExpiry } from '../src/services/roleExpiry.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { DAY_MS, addRole } from './helpers/roles.js'

useTestDatabase()

const HOUR_MS = 60 * 60 * 1000
const BODY = {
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

/** A verified NGO and its owner: { owner, org } (org as the API returns it). */
async function ngo() {
  made += 1
  const owner = await confirmedAccount(app, { accountType: 'ngo', name: 'Meera Iyer' })
  const created = await owner.client.post('/api/v1/orgs', { ...BODY, name: `Seva Trust ${made}` })
  expect(created.status).toBe(201)
  const org = created.body.organization
  await Organization.updateOne({ _id: org.id }, { $set: { 'verification.status': 'verified' } })
  return { owner, org }
}

/** A recruiter on the NGO's team: { user }. */
async function recruiter({ org }) {
  const member = await confirmedAccount(app, { accountType: 'ngo', name: 'Ravi Kumar' })
  await Membership.create({ organization: org.id, user: member.user._id, role: 'recruiter' })
  return member
}

/** A role of the NGO, open and listed and closing in ten days unless `fields` says otherwise. */
function role({ org }, fields = {}) {
  made += 1
  return addRole(org.slug, { title: `Reading Buddy ${made}`, ...fields })
}

const past = (ms = HOUR_MS) => new Date(Date.now() - ms)
const emailsTo = (address) => getOutbox().filter((email) => email.to === address)

describe('closeExpiredRoles', () => {
  it('closes open and paused roles past their deadline, with the reason deadline', async () => {
    const team = await ngo()
    const open = await role(team, { deadline: past() })
    const paused = await role(team, { status: 'paused', listed: false, pausedAt: past(DAY_MS), deadline: past() })

    const { closed } = await closeExpiredRoles()
    expect(closed).toBeGreaterThanOrEqual(2)

    for (const before of [open, paused]) {
      const after = await Opportunity.findById(before._id).lean()
      expect(after).toMatchObject({ status: 'closed', listed: false, closedReason: 'deadline' })
      // It closed when its deadline passed, whenever the job got to it.
      expect(after.closedAt.getTime()).toBe(before.deadline.getTime())
    }
  })

  it('leaves alone roles still before their deadline, drafts, roles in review and closed roles', async () => {
    const team = await ngo()
    const ahead = await role(team)
    const draft = await role(team, { status: 'draft', listed: false, publishedAt: null, deadline: past() })
    const inReview = await role(team, { status: 'in_review', listed: false, publishedAt: null, deadline: past() })
    const filled = await role(team, { status: 'closed', listed: false, closedReason: 'filled', closedAt: past(DAY_MS), deadline: past() })

    await closeExpiredRoles()

    expect(await Opportunity.findById(ahead._id).lean()).toMatchObject({ status: 'open', listed: true, closedReason: null })
    expect(await Opportunity.findById(draft._id).lean()).toMatchObject({ status: 'draft', closedReason: null })
    expect(await Opportunity.findById(inReview._id).lean()).toMatchObject({ status: 'in_review', closedReason: null })
    expect(await Opportunity.findById(filled._id).lean()).toMatchObject({ status: 'closed', closedReason: 'filled' })
  })

  it('records each close in the audit log, with HireNGO itself as the actor', async () => {
    const team = await ngo()
    const paused = await role(team, { status: 'paused', listed: false, deadline: past() })

    await closeExpiredRoles()

    const entries = await AuditLog.find({ 'target.id': paused._id }).lean()
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      actor: null,
      actorRole: 'system',
      action: OPPORTUNITY_ACTIONS.expire,
      target: { kind: 'opportunity' },
      data: { title: paused.title, from: 'paused', to: 'closed' },
      ip: null,
    })
  })

  it('closes a role only once, however often it runs', async () => {
    const team = await ngo()
    const open = await role(team, { deadline: past() })

    await closeExpiredRoles()
    const sent = getOutbox().length
    await closeExpiredRoles()

    expect(await AuditLog.countDocuments({ 'target.id': open._id })).toBe(1)
    expect(getOutbox().length).toBe(sent)
  })

  it('emails the person who posted the role, with a link to the closed roles', async () => {
    const team = await ngo()
    const member = await recruiter(team)
    const posted = await role(team, { createdBy: member.user._id, deadline: past() })

    await closeExpiredRoles()

    const email = emailsTo(member.user.email).find((item) => item.subject === `${posted.title} has closed`)
    expect(email).toBeDefined()
    expect(email.text).toContain('/org/opportunities?status=closed')
    expect(email.text).toContain('90 days')
    expect(emailsTo(team.owner.user.email).filter((item) => item.subject === email.subject)).toHaveLength(0)
  })

  it('emails the owner instead when the person who posted it has left the team', async () => {
    const team = await ngo()
    const member = await recruiter(team)
    const posted = await role(team, { createdBy: member.user._id, deadline: past() })
    await Membership.deleteOne({ user: member.user._id })

    await closeExpiredRoles()

    expect(emailsTo(member.user.email).filter((item) => item.subject === `${posted.title} has closed`)).toHaveLength(0)
    expect(emailsTo(team.owner.user.email).map((item) => item.subject)).toContain(`${posted.title} has closed`)
  })

  it('emails nobody for a suspended organization, but still closes its role', async () => {
    const team = await ngo()
    const posted = await role(team, { createdBy: team.owner.user._id, listed: false, deadline: past() })
    await Organization.updateOne({ _id: team.org.id }, { $set: { status: 'suspended' } })

    await closeExpiredRoles()

    expect(await Opportunity.findById(posted._id).lean()).toMatchObject({ status: 'closed', closedReason: 'deadline' })
    expect(emailsTo(team.owner.user.email).map((item) => item.subject)).not.toContain(`${posted.title} has closed`)
  })

  it('keeps the closed role page public, saying how it closed', async () => {
    const team = await ngo()
    const open = await role(team, { deadline: past() })

    await closeExpiredRoles()

    const res = await request(app).get(`/api/v1/opportunities/${open.slug}`)
    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({ status: 'closed', closedReason: 'deadline' })
  })
})

describe('startRoleExpiry', () => {
  it('runs soon after the server starts, then on every interval until stopped', async () => {
    const team = await ngo()
    const first = await role(team, { deadline: past() })
    const stop = startRoleExpiry({ firstRunMs: 10, everyMs: 100 })
    try {
      await vi.waitFor(async () => expect((await Opportunity.findById(first._id).lean()).status).toBe('closed'), {
        timeout: 5000,
        interval: 20,
      })
      const next = await role(team, { deadline: past() })
      await vi.waitFor(async () => expect((await Opportunity.findById(next._id).lean()).status).toBe('closed'), {
        timeout: 5000,
        interval: 20,
      })
    } finally {
      stop()
    }

    const after = await role(team, { deadline: past() })
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect((await Opportunity.findById(after._id).lean()).status).toBe('open')
  })

  it('logs a failed run and tries again on the next one', async () => {
    const team = await ngo()
    const open = await role(team, { deadline: past() })
    const find = vi.spyOn(Opportunity, 'find').mockImplementationOnce(() => {
      throw new Error('The database is not reachable.')
    })
    const stop = startRoleExpiry({ firstRunMs: 10, everyMs: 100 })
    try {
      await vi.waitFor(async () => expect((await Opportunity.findById(open._id).lean()).status).toBe('closed'), {
        timeout: 5000,
        interval: 20,
      })
      expect(find.mock.calls.length).toBeGreaterThanOrEqual(2)
    } finally {
      stop()
      find.mockRestore()
    }
  })
})
