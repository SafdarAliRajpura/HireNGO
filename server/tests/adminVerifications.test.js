// The staff review of NGO verifications: who may use it, the queue, the review page, the
// decisions with their audit entries and emails, and what the NGO sees afterwards.
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import AuditLog from '../src/models/AuditLog.js'
import File from '../src/models/File.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import TalentProfile from '../src/models/TalentProfile.js'
import { getOutbox } from '../src/services/mailer.js'
import { confirmedAccount, createAuthApp, lastEmailTo } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { PDF, PNG } from './helpers/files.js'
import { addRole } from './helpers/roles.js'

useTestDatabase()

const ADMIN = '/api/v1/admin/verifications'
const NOTE = 'The registration certificate is blurred.\n\n\nPlease upload a clearer scan.'

const BODY = {
  name: 'Seva Shiksha Trust',
  legalType: 'trust',
  description: 'We run evening learning centres for first-generation learners in Pune.',
  website: 'https://sevashiksha.org',
  email: 'contact@sevashiksha.org',
  phone: '+91 98765 43210',
  city: 'Pune',
  state: 'Maharashtra',
  foundedYear: 2011,
  causes: ['education'],
}

let app
let orgs = 0

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Organization.init(), Membership.init(), File.init(), AuditLog.init(), TalentProfile.init()])
})

/** A signed-in staff account in the given role: { client, user }. */
async function staffAccount(staffRole = 'moderator', name = 'Kabir Shah') {
  const account = await confirmedAccount(app, { accountType: 'talent', name })
  await mongoose.connection.db.collection('users').updateOne({ _id: account.user._id }, { $set: { accountType: 'staff', staffRole } })
  return account
}

/**
 * An NGO that has sent its verification for review: { client, user, org }. documents are the
 * kinds of certificate to upload.
 */
async function pendingOrganization({ documents = ['registration'], darpanId, registrationNumber, ...body } = {}) {
  orgs += 1
  const account = await confirmedAccount(app, { accountType: 'ngo', name: 'Meera Iyer' })
  const created = await account.client.post('/api/v1/orgs', { ...BODY, name: `Seva Trust ${orgs}`, ...body })
  expect(created.status).toBe(201)
  const org = created.body.organization
  const path = `/api/v1/orgs/${org.id}/verification`
  await account.client.put(path, {
    darpanId: darpanId ?? `MH/2020/${String(orgs).padStart(7, '0')}`,
    registrationNumber: registrationNumber ?? `E-${orgs} (PUN)`,
  })
  for (const kind of documents) {
    const uploaded = await account.client.upload(`${path}/documents?kind=${kind}`, PDF, { name: `${kind}.pdf`, type: 'application/pdf' })
    expect(uploaded.status).toBe(201)
  }
  const submitted = await account.client.post(`${path}/submit`)
  expect(submitted.status).toBe(200)
  return { ...account, org: submitted.body.organization }
}

describe('who can use the review', () => {
  it('asks a visitor to sign in', async () => {
    expect((await request(app).get(ADMIN)).status).toBe(401)
  })

  it('answers 404 to anyone who is not staff, as if it were not there (A-02)', async () => {
    const { org } = await pendingOrganization()
    for (const accountType of ['talent', 'ngo']) {
      const { client } = await confirmedAccount(app, { accountType })
      for (const res of [
        await client.get(ADMIN),
        await client.get(`${ADMIN}/${org.id}`),
        await client.post(`${ADMIN}/${org.id}/approve`, { badges: [] }),
      ]) {
        expect(res.status).toBe(404)
        expect(res.body.code).toBe('NOT_FOUND')
      }
    }
    expect((await Organization.findById(org.id).lean()).verification.status).toBe('pending')
  })

  it('lets support staff read but not decide (A-08)', async () => {
    const { org } = await pendingOrganization()
    const { client } = await staffAccount('support', 'Ira Sen')

    expect((await client.get(ADMIN)).status).toBe(200)
    const review = await client.get(`${ADMIN}/${org.id}`)
    expect(review.status).toBe(200)
    expect(review.body.canDecide).toBe(false)

    for (const res of [
      await client.post(`${ADMIN}/${org.id}/approve`, { badges: [] }),
      await client.post(`${ADMIN}/${org.id}/reject`, { reason: 'other', note: 'No.' }),
      await client.post(`${ADMIN}/${org.id}/revoke`, { reason: 'other', note: 'No.' }),
    ]) {
      expect(res.status).toBe(403)
      expect(res.body).toEqual({ message: 'Only moderators can make this decision.', code: 'FORBIDDEN' })
    }
    expect(await AuditLog.countDocuments({ 'target.id': org.id })).toBe(0)
  })
})

describe('the queue', () => {
  it('lists pending organizations oldest first, with the size of each queue', async () => {
    const older = await pendingOrganization()
    const newer = await pendingOrganization()
    await Organization.updateOne({ _id: older.org.id }, { 'verification.submittedAt': new Date(Date.now() - 3 * 86_400_000) })
    const { client } = await staffAccount()

    const res = await client.get(ADMIN)
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    const ids = res.body.items.map((item) => item.id)
    expect(ids.indexOf(older.org.id)).toBeLessThan(ids.indexOf(newer.org.id))
    expect(res.body.items.every((item) => item.status === 'pending')).toBe(true)
    expect(res.body).toMatchObject({ page: 1, limit: 20, total: ids.length })
    expect(res.body.counts.pending).toBe(ids.length)

    const item = res.body.items.find((candidate) => candidate.id === newer.org.id)
    expect(item).toMatchObject({
      name: newer.org.name,
      city: 'Pune',
      state: 'Maharashtra',
      legalType: 'trust',
      causes: ['education'],
      documents: 1,
      badges: [],
      checks: { darpanId: 'ok', duplicates: 0, emailDomain: 'match' },
    })
  })

  it('opens the verified and rejected queues, and refuses an unknown one', async () => {
    const { client } = await staffAccount()
    for (const status of ['verified', 'rejected']) {
      const res = await client.get(`${ADMIN}?status=${status}`)
      expect(res.status).toBe(200)
      expect(res.body.items.every((item) => item.status === status)).toBe(true)
    }
    const unknown = await client.get(`${ADMIN}?status=unsubmitted&page=0`)
    expect(unknown.status).toBe(400)
    expect(unknown.body.fields).toEqual({
      status: 'Unknown status. Use one of: pending, verified, rejected.',
      page: 'page must be a whole number from 1 to 1000.',
    })
  })

  it('flags shared registration details and a contact email off the website', async () => {
    const first = await pendingOrganization({ darpanId: 'KA/2015/2222222' })
    const second = await pendingOrganization({ darpanId: 'KA/2015/2222222', email: 'sevatrust@gmail.com' })
    const { client } = await staffAccount()

    const { items } = (await client.get(ADMIN)).body
    expect(items.find((item) => item.id === first.org.id).checks).toEqual({ darpanId: 'ok', duplicates: 1, emailDomain: 'match' })
    expect(items.find((item) => item.id === second.org.id).checks).toEqual({ darpanId: 'ok', duplicates: 1, emailDomain: 'mismatch' })
  })
})

describe('the review page', () => {
  it('shows the details, documents, owner, checks and earlier decisions', async () => {
    const twin = await pendingOrganization({ registrationNumber: 'SHARED-77' })
    const { org, user } = await pendingOrganization({ registrationNumber: 'SHARED-77', documents: ['registration', '80g'], website: '' })
    const { client } = await staffAccount()

    const res = await client.get(`${ADMIN}/${org.id}`)
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body.organization).toMatchObject({
      id: org.id,
      name: org.name,
      email: 'contact@sevashiksha.org',
      phone: '+91 98765 43210',
      website: '',
      status: 'active',
      badges: [],
    })
    expect(res.body.owner).toEqual({ name: 'Meera Iyer', email: user.email })
    expect(res.body.verification).toMatchObject({
      status: 'pending',
      registrationNumber: 'SHARED-77',
      reviewedAt: null,
      reviewedBy: null,
      reasonCode: null,
      reason: null,
    })
    expect(res.body.verification.documents.map((document) => [document.kind, document.file.name])).toEqual([
      ['registration', 'registration.pdf'],
      ['80g', '80g.pdf'],
    ])
    expect(res.body.checks).toEqual({
      darpanId: 'ok',
      duplicates: [{ id: twin.org.id, name: twin.org.name, status: 'pending', matches: ['registrationNumber'] }],
      emailDomain: { result: 'no-website', domain: 'sevashiksha.org', host: null },
    })
    expect(res.body.history).toEqual([])
    expect(res.body.canDecide).toBe(true)
  })

  it('answers 404 for an organization that does not exist', async () => {
    const { client } = await staffAccount()
    expect((await client.get(`${ADMIN}/${new mongoose.Types.ObjectId()}`)).status).toBe(404)
    expect((await client.get(`${ADMIN}/not-an-id`)).status).toBe(404)
    expect((await client.post(`${ADMIN}/not-an-id/approve`, { badges: [] })).status).toBe(404)
  })

  it('lets staff open the logo and verification documents, but not anyone’s CV', async () => {
    const { client: ngo, org } = await pendingOrganization()
    const logo = await ngo.upload(`/api/v1/orgs/${org.id}/logo`, PNG, { type: 'image/png', method: 'put' })
    const { client } = await staffAccount('support', 'Ira Sen')
    const { organization, verification } = (await client.get(`${ADMIN}/${org.id}`)).body

    expect(organization.logo.id).toBe(logo.body.organization.logo.id)
    for (const fileId of [organization.logo.id, verification.documents[0].file.id]) {
      const opened = await client.get(`/api/v1/files/${fileId}/open`)
      expect(opened.status).toBe(302)
      expect(opened.headers.location).toMatch(/^\/api\/v1\/files\/local\//)
    }

    const talent = await confirmedAccount(app, { accountType: 'talent' })
    expect((await talent.client.get(`/api/v1/files/${verification.documents[0].file.id}/open`)).status).toBe(404)
    const cv = await talent.client.upload('/api/v1/me/profile/cv', PDF, { name: 'cv.pdf', type: 'application/pdf', method: 'put' })
    expect(cv.status).toBe(200)
    expect((await client.get(`/api/v1/files/${cv.body.profile.cv.id}/open`)).status).toBe(404)
  })
})

describe('approving (A-03)', () => {
  it('verifies the NGO with its badges, records it and emails the owner', async () => {
    const { client: ngo, user: owner, org } = await pendingOrganization({ documents: ['registration', '12ab', '80g'] })
    const { client, user: moderator } = await staffAccount()

    const res = await client.post(`${ADMIN}/${org.id}/approve`, { badges: ['80g', '12a', '80g'] })
    expect(res.status).toBe(200)
    expect(res.body.organization.badges).toEqual(['12a', '80g'])
    expect(res.body.verification).toMatchObject({ status: 'verified', reviewedBy: 'Kabir Shah', reasonCode: null, reason: null })
    expect(Date.parse(res.body.verification.reviewedAt)).toBeGreaterThan(Date.now() - 60_000)
    expect(res.body.history).toEqual([
      { decision: 'approve', at: expect.any(String), by: 'Kabir Shah', badges: ['12a', '80g'], reason: null, note: null },
    ])

    const [entry] = await AuditLog.find({ 'target.id': org.id }).lean()
    expect(entry).toMatchObject({
      actorRole: 'moderator',
      action: 'organization.verify',
      target: { kind: 'organization' },
      data: { before: { status: 'pending', badges: [] }, after: { status: 'verified', badges: ['12a', '80g'] } },
    })
    expect(String(entry.actor)).toBe(String(moderator._id))
    expect(entry.ip).toBeTruthy()

    const email = lastEmailTo(owner.email)
    expect(email.subject).toBe(`${org.name} is verified on HireNGO`)
    expect(email.text).toContain('12A and 80G badges')
    expect(email.text).toContain('/org/verification')

    const seen = (await ngo.get('/api/v1/me/organization')).body.organization
    expect(seen.verification.status).toBe('verified')
    expect(seen.badges).toEqual(['12a', '80g'])
  })

  it('happens once: a second decision finds it already made', async () => {
    const { org } = await pendingOrganization()
    const { client } = await staffAccount()
    expect((await client.post(`${ADMIN}/${org.id}/approve`, {})).status).toBe(200)

    for (const res of [
      await client.post(`${ADMIN}/${org.id}/approve`, { badges: [] }),
      await client.post(`${ADMIN}/${org.id}/reject`, { reason: 'other', note: 'Too late.' }),
    ]) {
      expect(res.status).toBe(409)
      expect(res.body.code).toBe('VERIFICATION_CHANGED')
    }
    expect(await AuditLog.countDocuments({ 'target.id': org.id })).toBe(1)
  })

  it('gives a badge only for a certificate the NGO sent, and changes nothing otherwise', async () => {
    const { org } = await pendingOrganization({ documents: ['registration', '80g'] })
    const { client } = await staffAccount()
    const sent = getOutbox().length

    const res = await client.post(`${ADMIN}/${org.id}/approve`, { badges: ['80g', 'fcra', 'csr1'] })
    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({ badges: 'The NGO did not send the certificate for: CSR-1, FCRA.' })
    expect((await client.post(`${ADMIN}/${org.id}/approve`, { badges: ['gold'] })).body.fields).toEqual({
      'badges.0': 'Unknown badge. Use one of: 12a, 80g, csr1, fcra.',
    })

    const saved = await Organization.findById(org.id).lean()
    expect(saved.verification.status).toBe('pending')
    expect(saved.badges).toEqual([])
    expect(await AuditLog.countDocuments({ 'target.id': org.id })).toBe(0)
    expect(getOutbox().length).toBe(sent)
  })
})

describe('rejecting (A-04)', () => {
  it('needs a reason and a note', async () => {
    const { org } = await pendingOrganization()
    const { client } = await staffAccount()

    const res = await client.post(`${ADMIN}/${org.id}/reject`, { note: '   ' })
    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({ reason: 'Pick a reason.', note: 'Add a note that tells the NGO what to fix.' })
    expect((await client.post(`${ADMIN}/${org.id}/reject`, { reason: 'bored', note: 'x'.repeat(1001) })).body.fields).toEqual({
      reason: 'Pick a reason.',
      note: 'Keep the note to 1000 characters.',
    })
    expect((await Organization.findById(org.id).lean()).verification.status).toBe('pending')
    expect(await AuditLog.countDocuments({ 'target.id': org.id })).toBe(0)
  })

  it('tells the owner and admins why, and lets the NGO fix it and send it again', async () => {
    const { client: ngo, user: owner, org } = await pendingOrganization()
    const colleague = await confirmedAccount(app, { accountType: 'ngo', name: 'Ravi Admin' })
    const recruiter = await confirmedAccount(app, { accountType: 'ngo', name: 'Tara Recruiter' })
    await Membership.create([
      { organization: org.id, user: colleague.user._id, role: 'admin' },
      { organization: org.id, user: recruiter.user._id, role: 'recruiter' },
    ])
    const { client } = await staffAccount()

    const res = await client.post(`${ADMIN}/${org.id}/reject`, { reason: 'unreadable', note: NOTE })
    expect(res.status).toBe(200)
    expect(res.body.verification).toMatchObject({
      status: 'rejected',
      reasonCode: 'unreadable',
      reason: 'The registration certificate is blurred.\n\nPlease upload a clearer scan.',
    })
    expect(res.body.history[0]).toMatchObject({ decision: 'reject', reason: 'unreadable', note: expect.stringContaining('blurred') })
    expect((await AuditLog.findOne({ 'target.id': org.id }).lean()).action).toBe('organization.reject')

    for (const person of [owner, colleague.user]) {
      const email = lastEmailTo(person.email)
      expect(email.subject).toBe(`We could not verify ${org.name} yet`)
      expect(email.text).toContain('Reason: A document could not be read.')
      expect(email.text).toContain('“Please upload a clearer scan.”')
    }
    expect(getOutbox().some((email) => email.to === recruiter.user.email && email.subject.includes(org.name))).toBe(false)

    const seen = (await ngo.get('/api/v1/me/organization')).body.organization.verification
    expect(seen).toMatchObject({ status: 'rejected', reasonCode: 'unreadable', reason: expect.stringContaining('clearer scan') })

    const path = `/api/v1/orgs/${org.id}/verification`
    expect((await ngo.upload(`${path}/documents?kind=registration`, PDF, { type: 'application/pdf' })).status).toBe(201)
    const again = await ngo.post(`${path}/submit`)
    expect(again.status).toBe(200)
    expect(again.body.organization.verification).toMatchObject({ status: 'pending', reasonCode: null, reason: null })
  })
})

describe('revoking (A-05)', () => {
  it('takes back a verification with its badges, and only a verified one', async () => {
    const { client: ngo, user: owner, org } = await pendingOrganization({ documents: ['registration', 'fcra'] })
    const { client } = await staffAccount()

    const early = await client.post(`${ADMIN}/${org.id}/revoke`, { reason: 'mismatch', note: 'Not yet.' })
    expect(early.status).toBe(409)
    expect(early.body.code).toBe('VERIFICATION_CHANGED')

    await client.post(`${ADMIN}/${org.id}/approve`, { badges: ['fcra'] })
    const res = await client.post(`${ADMIN}/${org.id}/revoke`, { reason: 'mismatch', note: 'The FCRA number belongs to another trust.' })
    expect(res.status).toBe(200)
    expect(res.body.organization.badges).toEqual([])
    expect(res.body.verification).toMatchObject({ status: 'rejected', reasonCode: 'mismatch' })
    expect(res.body.history.map((item) => item.decision)).toEqual(['revoke', 'approve'])

    const entry = await AuditLog.findOne({ 'target.id': org.id, action: 'organization.revoke' }).lean()
    expect(entry.data).toMatchObject({
      before: { status: 'verified', badges: ['fcra'] },
      after: { status: 'rejected', badges: [], reasonCode: 'mismatch' },
      reason: 'mismatch',
    })
    expect(lastEmailTo(owner.email).subject).toBe(`${org.name} is no longer verified on HireNGO`)

    const seen = (await ngo.get('/api/v1/me/organization')).body.organization
    expect(seen.badges).toEqual([])
    expect(seen.verification.reason).toBe('The FCRA number belongs to another trust.')
  })
})

describe('the organization’s roles', () => {
  it('are listed once it is approved, and leave the listing when it is revoked', async () => {
    const { org } = await pendingOrganization({ documents: ['registration'] })
    const { client } = await staffAccount()
    // An open role waiting for the organization to be verified, and a draft.
    const open = await addRole(org.slug, { title: `Waiting Role ${org.slug}`, listed: false })
    const draft = await addRole(org.slug, { title: `Draft Role ${org.slug}`, status: 'draft', listed: false, publishedAt: null })
    const listed = async () => (await Opportunity.findById(open._id).lean()).listed
    const search = async () => (await request(app).get(`/api/v1/opportunities?q=waiting%20role%20${org.slug}`)).body.total

    expect(await search()).toBe(0)
    await client.post(`${ADMIN}/${org.id}/approve`, { badges: [] })
    expect(await listed()).toBe(true)
    expect(await search()).toBe(1)
    expect((await Opportunity.findById(draft._id).lean()).listed).toBe(false)

    await client.post(`${ADMIN}/${org.id}/revoke`, { reason: 'mismatch', note: 'The registration number belongs to another trust.' })
    expect(await listed()).toBe(false)
    expect(await search()).toBe(0)
  })
})

describe('the audit log', () => {
  it('can only be added to', async () => {
    const { org } = await pendingOrganization()
    const { client } = await staffAccount()
    await client.post(`${ADMIN}/${org.id}/approve`, { badges: [] })
    const entry = await AuditLog.findOne({ 'target.id': org.id })

    await expect(AuditLog.updateOne({ _id: entry._id }, { action: 'changed' })).rejects.toThrow('cannot be changed or deleted')
    await expect(AuditLog.deleteMany({})).rejects.toThrow('cannot be changed or deleted')
    await expect(AuditLog.findOneAndDelete({ _id: entry._id })).rejects.toThrow('cannot be changed or deleted')
    await expect(entry.deleteOne()).rejects.toThrow('cannot be changed or deleted')
    entry.action = 'changed'
    await expect(entry.save()).rejects.toThrow('cannot be changed or deleted')
    expect((await AuditLog.findById(entry._id).lean()).action).toBe('organization.verify')
  })
})

describe('an organization its owner has closed', () => {
  it('leaves the waiting queue and takes no decision', async () => {
    const { client: staff } = await staffAccount()
    const ngo = await pendingOrganization()
    const before = await staff.get(ADMIN)
    expect(before.body.items.map((item) => item.id)).toContain(ngo.org.id)

    const closed = await ngo.client.post(`/api/v1/orgs/${ngo.org.id}/close`, { name: ngo.org.name })
    expect(closed.status).toBe(200)

    const after = await staff.get(ADMIN)
    expect(after.body.items.map((item) => item.id)).not.toContain(ngo.org.id)
    expect(after.body.counts.pending).toBe(before.body.counts.pending - 1)

    const approve = await staff.post(`${ADMIN}/${ngo.org.id}/approve`, { badges: [] })
    expect(approve.status).toBe(409)
    expect(approve.body.code).toBe('ORGANIZATION_CLOSED')
  })
})
