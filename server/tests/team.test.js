// An organization's team: invites by email, the invite link, joining, roles, removing and
// leaving, and handing over ownership (docs/MVP_SPEC.md, B5, N-09, N-10 and 8.4).
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { TEAM_ACTIONS, TEAM_MAX_MEMBERS, TEAM_MAX_PENDING_INVITES } from '../src/constants/team.js'
import AuditLog from '../src/models/AuditLog.js'
import Invite from '../src/models/Invite.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { confirmedAccount, createAuthApp, lastEmailTo, linkIn } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { addRole } from './helpers/roles.js'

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
  await Promise.all([Organization.init(), Membership.init(), Invite.init(), AuditLog.init()])
})

/** A fresh address no account uses yet. */
function newAddress(name = 'colleague') {
  made += 1
  return `${name}-${made}-${Date.now()}@team.example`
}

/** An NGO with its owner signed in: { client, user, org, paths }. */
async function team(name = 'Meera Iyer') {
  made += 1
  const owner = await confirmedAccount(app, { accountType: 'ngo', name })
  const created = await owner.client.post('/api/v1/orgs', { ...BODY, name: `Seva Trust ${made}` })
  expect(created.status).toBe(201)
  const org = created.body.organization
  const base = `/api/v1/orgs/${org.id}`
  return { ...owner, org, paths: { members: `${base}/members`, invites: `${base}/invites`, transfer: `${base}/transfer` } }
}

/** Invites an address and returns the token from the email's link. */
async function invite(owner, email, role = 'recruiter') {
  const res = await owner.client.post(owner.paths.invites, { email, role })
  expect(res.status).toBe(201)
  return tokenFrom(lastEmailTo(email))
}

function tokenFrom(email) {
  const match = linkIn(email).match(/^\/invite\/([\w-]+)$/)
  if (!match) throw new Error(`No invite link in "${email.subject}"`)
  return match[1]
}

/** A team with a member who joined through an invite: { owner, member }. */
async function teamWithMember(role = 'recruiter', name = 'Ravi Kumar') {
  const owner = await team()
  const email = newAddress()
  const token = await invite(owner, email, role)
  const member = await confirmedAccount(app, { accountType: 'ngo', name, email })
  const joined = await member.client.post(`/api/v1/invites/${token}/accept`)
  expect(joined.status).toBe(200)
  return { owner, member }
}

describe('inviting someone', () => {
  it('emails a link that works for seven days and lists the invite as pending', async () => {
    const owner = await team()
    const email = newAddress()

    const res = await owner.client.post(owner.paths.invites, { email: `  ${email.toUpperCase()} `, role: 'admin' })
    expect(res.status).toBe(201)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body.invites).toHaveLength(1)
    const [listed] = res.body.invites
    expect(listed).toMatchObject({ email, role: 'admin', status: 'pending', invitedBy: 'Meera Iyer' })
    const days = (new Date(listed.expiresAt) - new Date(listed.sentAt)) / 86_400_000
    expect(days).toBe(7)

    const sent = lastEmailTo(email)
    expect(sent.subject).toBe(`Meera Iyer invited you to join ${owner.org.name} on HireNGO`)
    expect(sent.text).toContain('As an Admin you can change the profile')
    const token = tokenFrom(sent)
    expect(token).toMatch(/^[\w-]{43}$/)

    // Only the token's hash is kept.
    const stored = await Invite.findById(listed.id).lean()
    expect(stored.tokenHash).not.toContain(token)
    expect(JSON.stringify(stored)).not.toContain(token)

    const entry = await AuditLog.findOne({ 'target.id': owner.org.id, action: TEAM_ACTIONS.invite }).lean()
    expect(entry).toMatchObject({ actorRole: 'owner', data: { email, role: 'admin' } })
  })

  it('checks the address and the role', async () => {
    const owner = await team()
    const res = await owner.client.post(owner.paths.invites, { email: 'not an address', role: 'owner' })
    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({
      email: 'Enter an email address such as name@example.org.',
      role: 'Choose Admin or Recruiter.',
    })
  })

  it('refuses a second invite to the same address while the first is waiting', async () => {
    const owner = await team()
    const email = newAddress()
    await invite(owner, email)

    const res = await owner.client.post(owner.paths.invites, { email, role: 'admin' })
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('INVITE_PENDING')
    expect(res.body.fields.email).toMatch(/already waiting/)
  })

  it('replaces an expired invite to the same address', async () => {
    const owner = await team()
    const email = newAddress()
    const oldToken = await invite(owner, email)
    await Invite.updateOne({ email }, { expiresAt: new Date(Date.now() - 1000) })

    const res = await owner.client.post(owner.paths.invites, { email, role: 'admin' })
    expect(res.status).toBe(201)
    expect(res.body.invites).toHaveLength(1)
    expect(res.body.invites[0]).toMatchObject({ role: 'admin', status: 'pending' })
    expect((await request(app).get(`/api/v1/invites/${oldToken}`)).body.invite.status).toBe('expired')
  })

  it('refuses someone who is already on the team', async () => {
    const { owner, member } = await teamWithMember()
    const res = await owner.client.post(owner.paths.invites, { email: member.user.email, role: 'admin' })
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('ALREADY_MEMBER')
  })

  it(`keeps to ${TEAM_MAX_PENDING_INVITES} invites waiting at once`, async () => {
    const owner = await team()
    for (let n = 0; n < TEAM_MAX_PENDING_INVITES; n += 1) {
      const res = await owner.client.post(owner.paths.invites, { email: newAddress(), role: 'recruiter' })
      expect(res.status).toBe(201)
    }
    const res = await owner.client.post(owner.paths.invites, { email: newAddress(), role: 'recruiter' })
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('TOO_MANY_INVITES')
  })

  it(`refuses invites once the team has ${TEAM_MAX_MEMBERS} members`, async () => {
    const owner = await team()
    const others = Array.from({ length: TEAM_MAX_MEMBERS - 1 }, () => ({
      organization: owner.org.id,
      user: new mongoose.Types.ObjectId(),
      role: 'recruiter',
    }))
    await Membership.insertMany(others)

    const res = await owner.client.post(owner.paths.invites, { email: newAddress(), role: 'recruiter' })
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('TEAM_FULL')
  })

  it('limits how many invite emails a team sends in an hour', async () => {
    const owner = await team()
    const entries = Array.from({ length: 30 }, () => ({
      actor: owner.user._id,
      actorRole: 'owner',
      action: TEAM_ACTIONS.invite,
      target: { kind: 'organization', id: owner.org.id },
      at: new Date(),
    }))
    await AuditLog.insertMany(entries)

    const res = await owner.client.post(owner.paths.invites, { email: newAddress(), role: 'recruiter' })
    expect(res.status).toBe(429)
    expect(res.body.code).toBe('INVITE_LIMIT')
  })
})

describe('resending and withdrawing', () => {
  it('sends a new link and stops the old one, but not twice in a minute', async () => {
    const owner = await team()
    const email = newAddress()
    const oldToken = await invite(owner, email)
    const { id } = (await owner.client.get(owner.paths.invites)).body.invites[0]

    const tooSoon = await owner.client.post(`${owner.paths.invites}/${id}/resend`)
    expect(tooSoon.status).toBe(429)
    expect(tooSoon.body.code).toBe('RESEND_TOO_SOON')

    await Invite.updateOne({ _id: id }, { sentAt: new Date(Date.now() - 2 * 86_400_000), expiresAt: new Date(Date.now() - 1000) })
    const res = await owner.client.post(`${owner.paths.invites}/${id}/resend`)
    expect(res.status).toBe(200)
    expect(res.body.invites[0]).toMatchObject({ id, status: 'pending' })

    const newToken = tokenFrom(lastEmailTo(email))
    expect(newToken).not.toBe(oldToken)
    expect((await request(app).get(`/api/v1/invites/${oldToken}`)).status).toBe(404)
    expect((await request(app).get(`/api/v1/invites/${newToken}`)).body.invite.status).toBe('pending')
    expect(await AuditLog.countDocuments({ 'target.id': owner.org.id, action: TEAM_ACTIONS.resend })).toBe(1)
  })

  it('withdraws an invite, so its link says it has expired and nothing changes (N-09)', async () => {
    const owner = await team()
    const email = newAddress()
    const token = await invite(owner, email)
    const { id } = (await owner.client.get(owner.paths.invites)).body.invites[0]

    const res = await owner.client.delete(`${owner.paths.invites}/${id}`)
    expect(res.status).toBe(200)
    expect(res.body.invites).toEqual([])
    expect((await request(app).get(`/api/v1/invites/${token}`)).body.invite.status).toBe('expired')

    const invited = await confirmedAccount(app, { accountType: 'ngo', email })
    const accept = await invited.client.post(`/api/v1/invites/${token}/accept`)
    expect(accept.status).toBe(410)
    expect(accept.body).toEqual({
      message: 'This invite has expired. Ask whoever invited you to send a new one.',
      code: 'INVITE_EXPIRED',
    })
    expect(await Membership.exists({ user: invited.user._id })).toBeNull()
    expect((await owner.client.delete(`${owner.paths.invites}/${id}`)).status).toBe(404)
  })
})

describe('the invite link', () => {
  it('shows the organization, the role, the address and whether it still works', async () => {
    const owner = await team()
    const email = newAddress()
    const token = await invite(owner, email, 'admin')

    const res = await request(app).get(`/api/v1/invites/${token}`)
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body.invite).toMatchObject({
      organization: { name: owner.org.name, city: 'Pune', state: 'Maharashtra', causes: ['education'] },
      role: 'admin',
      email,
      invitedBy: 'Meera Iyer',
      status: 'pending',
    })
  })

  it('answers 404 for a link that never existed', async () => {
    for (const token of ['made-up-token', 'x'.repeat(200)]) {
      const res = await request(app).get(`/api/v1/invites/${token}`)
      expect(res.status).toBe(404)
      expect(res.body.code).toBe('INVITE_NOT_FOUND')
    }
  })
})

describe('joining', () => {
  it('lets a new NGO account with the invited address join in the invited role (N-09)', async () => {
    const owner = await team()
    const email = newAddress()
    const token = await invite(owner, email, 'admin')
    const invited = await confirmedAccount(app, { accountType: 'ngo', name: 'Ravi Kumar', email })

    const res = await invited.client.post(`/api/v1/invites/${token}/accept`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ organization: { id: owner.org.id, name: owner.org.name }, role: 'admin' })

    const mine = await invited.client.get('/api/v1/me/organization')
    expect(mine.body).toMatchObject({ organization: { id: owner.org.id }, role: 'admin' })
    expect((await request(app).get(`/api/v1/invites/${token}`)).body.invite.status).toBe('accepted')
    expect((await owner.client.get(owner.paths.invites)).body.invites).toEqual([])

    const membership = await Membership.findOne({ user: invited.user._id }).lean()
    expect(String(membership.invitedBy)).toBe(String(owner.user._id))
    const entry = await AuditLog.findOne({ 'target.id': owner.org.id, action: TEAM_ACTIONS.join }).lean()
    expect(String(entry.actor)).toBe(String(invited.user._id))

    const again = await invited.client.post(`/api/v1/invites/${token}/accept`)
    expect(again.status).toBe(409)
    expect(again.body.code).toBe('INVITE_USED')
  })

  it('refuses an expired invite, and nothing changes (N-09)', async () => {
    const owner = await team()
    const email = newAddress()
    const token = await invite(owner, email)
    await Invite.updateOne({ email }, { expiresAt: new Date(Date.now() - 1000) })
    const invited = await confirmedAccount(app, { accountType: 'ngo', email })

    expect((await request(app).get(`/api/v1/invites/${token}`)).body.invite.status).toBe('expired')
    const res = await invited.client.post(`/api/v1/invites/${token}/accept`)
    expect(res.status).toBe(410)
    expect(await Membership.exists({ user: invited.user._id })).toBeNull()
  })

  it('needs a signed-in account with the invited address', async () => {
    const owner = await team()
    const token = await invite(owner, newAddress())

    expect((await request(app).post(`/api/v1/invites/${token}/accept`).set('Origin', 'http://localhost:5173')).status).toBe(401)

    const someoneElse = await confirmedAccount(app, { accountType: 'ngo' })
    const res = await someoneElse.client.post(`/api/v1/invites/${token}/accept`)
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('INVITE_EMAIL_MISMATCH')
    expect(await Membership.exists({ user: someoneElse.user._id })).toBeNull()
  })

  it('refuses a job seeker account, and someone already in an organization', async () => {
    const owner = await team()
    const talentEmail = newAddress()
    const talentToken = await invite(owner, talentEmail)
    const talent = await confirmedAccount(app, { accountType: 'talent', email: talentEmail })
    const wrongType = await talent.client.post(`/api/v1/invites/${talentToken}/accept`)
    expect(wrongType.status).toBe(403)
    expect(wrongType.body.code).toBe('WRONG_ACCOUNT_TYPE')

    const elsewhere = await team('Anita Das')
    const token = await invite(owner, elsewhere.user.email)
    const res = await elsewhere.client.post(`/api/v1/invites/${token}/accept`)
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('ALREADY_IN_ORGANIZATION')
  })
})

describe('the team list', () => {
  it('shows every member to every member, owner first, and nothing to anyone else', async () => {
    const { owner, member } = await teamWithMember('recruiter', 'Ravi Kumar')

    const res = await member.client.get(owner.paths.members)
    expect(res.status).toBe(200)
    expect(res.body.role).toBe('recruiter')
    expect(res.body.members).toEqual([
      expect.objectContaining({ name: 'Meera Iyer', email: owner.user.email, role: 'owner', you: false }),
      expect.objectContaining({ name: 'Ravi Kumar', email: member.user.email, role: 'recruiter', you: true }),
    ])

    const outsider = await confirmedAccount(app, { accountType: 'ngo' })
    expect((await outsider.client.get(owner.paths.members)).status).toBe(404)
  })

  it('lets a recruiter see the team but not change it (N-10)', async () => {
    const { owner, member } = await teamWithMember('recruiter')
    const ownerPath = `${owner.paths.members}/${owner.user._id}`
    for (const res of [
      await member.client.get(owner.paths.invites),
      await member.client.post(owner.paths.invites, { email: newAddress(), role: 'recruiter' }),
      await member.client.patch(ownerPath, { role: 'recruiter' }),
      await member.client.delete(ownerPath),
    ]) {
      expect(res.status).toBe(403)
      expect(res.body.code).toBe('FORBIDDEN')
    }
  })
})

describe('changing the team', () => {
  it('changes a member’s role, with an audit entry', async () => {
    const { owner, member } = await teamWithMember('recruiter')
    const res = await owner.client.patch(`${owner.paths.members}/${member.user._id}`, { role: 'admin' })
    expect(res.status).toBe(200)
    expect(res.body.members.find((person) => !person.you).role).toBe('admin')

    const entry = await AuditLog.findOne({ 'target.id': owner.org.id, action: TEAM_ACTIONS.role }).lean()
    expect(entry.data).toMatchObject({ before: 'recruiter', after: 'admin' })
  })

  it('never changes the owner’s role, and an admin cannot remove the owner', async () => {
    const { owner, member } = await teamWithMember('admin')
    const ownerPath = `${owner.paths.members}/${owner.user._id}`

    const demote = await member.client.patch(ownerPath, { role: 'recruiter' })
    expect(demote.status).toBe(403)
    const remove = await member.client.delete(ownerPath)
    expect(remove.status).toBe(409)
    expect(remove.body.code).toBe('OWNER_CANNOT_LEAVE')
    expect((await owner.client.delete(ownerPath)).body.message).toMatch(/Hand over ownership/)
  })

  it('removes a member, who then sees no organization', async () => {
    const { owner, member } = await teamWithMember('recruiter')
    const res = await owner.client.delete(`${owner.paths.members}/${member.user._id}`)
    expect(res.status).toBe(200)
    expect(res.body.members).toHaveLength(1)
    expect((await member.client.get('/api/v1/me/organization')).body).toEqual({ organization: null, role: null })
    expect((await member.client.get(owner.paths.members)).status).toBe(404)
    expect(await AuditLog.countDocuments({ 'target.id': owner.org.id, action: TEAM_ACTIONS.remove })).toBe(1)
  })

  it('lets a recruiter leave', async () => {
    const { owner, member } = await teamWithMember('recruiter')
    const res = await member.client.delete(`${owner.paths.members}/${member.user._id}`)
    expect(res.status).toBe(200)
    expect(res.body.role).toBeNull()
    expect(await AuditLog.countDocuments({ 'target.id': owner.org.id, action: TEAM_ACTIONS.leave })).toBe(1)
  })

  it('hands over ownership, and the old owner becomes an admin', async () => {
    const { owner, member } = await teamWithMember('admin')

    const notOwner = await member.client.post(owner.paths.transfer, { userId: String(owner.user._id) })
    expect(notOwner.status).toBe(403)
    const stranger = await owner.client.post(owner.paths.transfer, { userId: String(new mongoose.Types.ObjectId()) })
    expect(stranger.status).toBe(400)
    expect(stranger.body.fields.userId).toBe('Choose a member of your team.')

    const res = await owner.client.post(owner.paths.transfer, { userId: String(member.user._id) })
    expect(res.status).toBe(200)
    expect(res.body.role).toBe('admin')
    expect(res.body.members[0]).toMatchObject({ userId: String(member.user._id), role: 'owner' })
    expect(await Membership.countDocuments({ organization: owner.org.id, role: 'owner' })).toBe(1)
    const entry = await AuditLog.findOne({ 'target.id': owner.org.id, action: TEAM_ACTIONS.transfer }).lean()
    expect(String(entry.data.to)).toBe(String(member.user._id))
  })
})

describe('closing the organization', () => {
  const closePath = (owner) => `/api/v1/orgs/${owner.org.id}/close`

  it('closes it for good once the owner types its name, and everyone leaves the team', async () => {
    const { owner, member } = await teamWithMember('admin')
    const waiting = newAddress()
    const token = await invite(owner, waiting)
    // Listed in the directory until it closes.
    await Organization.updateOne({ _id: owner.org.id }, { $set: { 'verification.status': 'verified' } })
    const { slug } = await Organization.findById(owner.org.id).lean()
    expect((await request(app).get(`/api/v1/ngos/${slug}`)).status).toBe(200)

    const typed = `  ${owner.org.name.toUpperCase().replace(' ', '   ')} `
    const res = await owner.client.post(closePath(owner), { name: typed })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ closed: true })
    expect(res.headers['cache-control']).toBe('no-store')

    const org = await Organization.findById(owner.org.id).lean()
    expect(org.status).toBe('closed')
    expect(String(org.closure.by)).toBe(String(owner.user._id))
    expect(org.closure.at).toBeInstanceOf(Date)
    expect(await Membership.countDocuments({ organization: owner.org.id })).toBe(0)
    expect((await request(app).get(`/api/v1/ngos/${slug}`)).status).toBe(404)

    // The open invite is withdrawn, so its link no longer works.
    expect((await Invite.findOne({ organization: owner.org.id, email: waiting }).lean()).revokedAt).toBeInstanceOf(Date)
    expect((await request(app).get(`/api/v1/invites/${token}`)).body.invite.status).toBe('expired')

    const entry = await AuditLog.findOne({ 'target.id': owner.org.id, action: TEAM_ACTIONS.close }).lean()
    expect(entry.actorRole).toBe('owner')
    expect(entry.data.invitesWithdrawn).toBe(1)
    expect(entry.data.members.map((one) => one.role).sort()).toEqual(['admin', 'owner'])

    // Neither belongs to it any more, so each may start or join another organization.
    for (const person of [owner, member]) {
      expect((await person.client.get('/api/v1/me/organization')).body).toEqual({ organization: null, role: null })
    }
    const again = await owner.client.post('/api/v1/orgs', { ...BODY, name: `${owner.org.name} Again` })
    expect(again.status).toBe(201)
    expect((await owner.client.post(closePath(owner), { name: owner.org.name })).status).toBe(404)
  })

  it('closes its roles too, except drafts, which were never public', async () => {
    const owner = await team()
    await Organization.updateOne({ _id: owner.org.id }, { $set: { 'verification.status': 'verified' } })
    const { slug } = await Organization.findById(owner.org.id).lean()
    const open = await addRole(slug, { title: `Open Role ${slug}` })
    const paused = await addRole(slug, { title: `Paused Role ${slug}`, status: 'paused', listed: false, pausedAt: new Date() })
    const draft = await addRole(slug, { title: `Draft Role ${slug}`, status: 'draft', listed: false, publishedAt: null })
    const filled = await addRole(slug, { title: `Filled Role ${slug}`, status: 'closed', listed: false, closedReason: 'filled' })

    expect((await owner.client.post(closePath(owner), { name: owner.org.name })).status).toBe(200)

    const after = async (role) => Opportunity.findById(role._id).lean()
    for (const role of [open, paused]) {
      expect(await after(role)).toMatchObject({ status: 'closed', closedReason: 'ngo', listed: false, closedAt: expect.any(Date) })
    }
    expect(await after(draft)).toMatchObject({ status: 'draft' })
    expect(await after(filled)).toMatchObject({ closedReason: 'filled' })
    const entry = await AuditLog.findOne({ 'target.id': owner.org.id, action: TEAM_ACTIONS.close }).lean()
    expect(entry.data.rolesClosed).toBe(2)

    // The closed role's page still answers, without a link to the profile that is gone.
    const page = await request(app).get(`/api/v1/opportunities/${open.slug}`)
    expect(page.status).toBe(200)
    expect(page.body.opportunity).toMatchObject({ status: 'closed', organization: { profile: false } })
  })

  it.each([
    ['the wrong name', { name: 'Some Other Trust' }, /^Type the name exactly as it is shown: Seva Trust \d+$/],
    ['no name', {}, /^Type the name of the organization to confirm\.$/],
    ['only spaces', { name: '   ' }, /^Type the name of the organization to confirm\.$/],
  ])('refuses %s and changes nothing', async (_case, body, message) => {
    const owner = await team()
    const res = await owner.client.post(closePath(owner), body)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields.name).toMatch(message)
    expect((await Organization.findById(owner.org.id).lean()).status).toBe('active')
    expect(await Membership.countDocuments({ organization: owner.org.id })).toBe(1)
  })

  it.each(['admin', 'recruiter'])('lets only the owner close it, not an %s', async (role) => {
    const { owner, member } = await teamWithMember(role)
    const res = await member.client.post(closePath(owner), { name: owner.org.name })
    expect(res.status).toBe(403)
    expect(res.body).toEqual({ message: 'Only the owner can do this.', code: 'FORBIDDEN' })
    expect((await Organization.findById(owner.org.id).lean()).status).toBe('active')
  })

  it('answers 404 to someone outside the team, and 401 to a visitor', async () => {
    const owner = await team()
    const stranger = await confirmedAccount(app, { accountType: 'ngo', name: 'Nisha Rao' })
    expect((await stranger.client.post(closePath(owner), { name: owner.org.name })).status).toBe(404)
    expect((await request(app).post(closePath(owner)).set('Origin', 'http://localhost:5173').send({ name: owner.org.name })).status).toBe(401)
  })

  it('cannot close a suspended organization', async () => {
    const owner = await team()
    await Organization.updateOne({ _id: owner.org.id }, { $set: { status: 'suspended' } })
    const res = await owner.client.post(closePath(owner), { name: owner.org.name })
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('ORGANIZATION_NOT_ACTIVE')
    expect(await Membership.countDocuments({ organization: owner.org.id })).toBe(1)
  })
})
