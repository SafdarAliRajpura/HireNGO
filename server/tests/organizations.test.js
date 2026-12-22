// NGO onboarding's API: the organization, its logo and its verification details and documents.
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import File from '../src/models/File.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { memoryObjects } from '../src/services/storage.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { JPEG, PDF, PNG, WEBP, sized } from './helpers/files.js'
import { addRole } from './helpers/roles.js'

useTestDatabase()

const MB = 1024 * 1024

const BODY = {
  name: 'Seva Shiksha Trust',
  legalType: 'trust',
  description: 'We run evening learning centres for first-generation learners in Pune.',
  website: 'sevashiksha.org',
  email: 'Contact@SevaShiksha.org',
  phone: '+91 98765 43210',
  city: 'Pune',
  state: 'Maharashtra',
  foundedYear: 2011,
  causes: ['education', 'child-welfare'],
}

let app

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Organization.init(), Membership.init(), File.init()])
})

/** A confirmed NGO account that has made an organization: { client, user, org }. */
async function withOrganization(body = BODY) {
  const account = await confirmedAccount(app, { accountType: 'ngo' })
  const res = await account.client.post('/api/v1/orgs', body)
  expect(res.status).toBe(201)
  return { ...account, org: res.body.organization }
}

describe('who can make an organization', () => {
  it('asks a visitor to sign in', async () => {
    expect((await request(app).get('/api/v1/me/organization')).status).toBe(401)
    expect((await request(app).post('/api/v1/orgs').set('Origin', 'http://localhost:5173').send(BODY)).status).toBe(401)
  })

  it('refuses a job seeker with 403 WRONG_ACCOUNT_TYPE', async () => {
    const { client } = await confirmedAccount(app, { accountType: 'talent' })
    const res = await client.post('/api/v1/orgs', BODY)
    expect(res.status).toBe(403)
    expect(res.body).toEqual({ message: 'This is only for NGO accounts.', code: 'WRONG_ACCOUNT_TYPE' })
  })

  it('has no organization before onboarding', async () => {
    const { client } = await confirmedAccount(app, { accountType: 'ngo' })
    const res = await client.get('/api/v1/me/organization')
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body).toEqual({ organization: null, role: null })
  })
})

describe('making the organization (N-01)', () => {
  it('creates it unverified, with the caller as its Owner', async () => {
    const { client, user, org } = await withOrganization()

    expect(org).toMatchObject({
      name: 'Seva Shiksha Trust',
      slug: 'seva-shiksha-trust',
      legalType: 'trust',
      website: 'https://sevashiksha.org',
      email: 'contact@sevashiksha.org',
      phone: '+91 98765 43210',
      city: 'Pune',
      state: 'Maharashtra',
      foundedYear: 2011,
      causes: ['education', 'child-welfare'],
      mission: '',
      impact: [],
      statesServed: [],
      social: { facebook: '', instagram: '', linkedin: '', x: '', youtube: '' },
      logo: null,
      status: 'active',
      verification: { status: 'unsubmitted', darpanId: '', registrationNumber: '', documents: [], submittedAt: null, reason: null },
      badges: [],
    })
    expect(org.verification).not.toHaveProperty('possibleDuplicates')

    const membership = await Membership.findOne({ user: user._id }).lean()
    expect(membership).toMatchObject({ role: 'owner' })
    expect(String(membership.organization)).toBe(org.id)

    const mine = await client.get('/api/v1/me/organization')
    expect(mine.body).toEqual({ organization: org, role: 'owner' })
  })

  it('gives a second organization with the same name its own address', async () => {
    const first = await withOrganization({ ...BODY, name: 'Ujjwal Path' })
    const second = await withOrganization({ ...BODY, name: 'Ujjwal  Path' })
    expect(first.org.slug).toBe('ujjwal-path')
    expect(second.org.slug).toBe('ujjwal-path-2')
  })

  it('makes only one organization per person', async () => {
    const { client } = await withOrganization({ ...BODY, name: 'Only One' })
    const res = await client.post('/api/v1/orgs', { ...BODY, name: 'Another One' })
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('ALREADY_IN_ORGANIZATION')
    expect(await Organization.exists({ name: 'Another One' })).toBeNull()
  })

  it('lists every field that needs fixing', async () => {
    const { client } = await confirmedAccount(app, { accountType: 'ngo' })
    const res = await client.post('/api/v1/orgs', {
      name: ' ',
      legalType: 'company',
      description: '',
      website: 'not a site',
      email: 'nobody',
      phone: '12345',
      city: '',
      state: 'Atlantis',
      foundedYear: new Date().getFullYear() + 1,
      causes: ['education', 'healthcare', 'environment', 'child-welfare', 'animal-welfare'],
    })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(Object.keys(res.body.fields).sort()).toEqual(
      ['causes', 'city', 'description', 'email', 'foundedYear', 'legalType', 'name', 'phone', 'state', 'website'].sort(),
    )
    expect(res.body.fields.causes).toBe('Pick up to 4 causes.')
    expect(res.body.fields.phone).toMatch(/10 to 13 digits/)
  })

  it('needs at least one cause and refuses unknown fields', async () => {
    const { client } = await confirmedAccount(app, { accountType: 'ngo' })
    const res = await client.post('/api/v1/orgs', { ...BODY, causes: [], verified: true })
    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({ causes: 'Pick at least one cause.', verified: 'Unknown field "verified".' })
  })

  it('may leave out the website and founding year', async () => {
    const rest = Object.fromEntries(Object.entries(BODY).filter(([key]) => !['website', 'foundedYear'].includes(key)))
    const { org } = await withOrganization({ ...rest, name: 'No Site Society' })
    expect(org).toMatchObject({ website: '', foundedYear: null })
  })
})

describe('reading and changing it', () => {
  it('lets members read it, and no one else (N-16)', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Private Matters' })
    expect((await client.get(`/api/v1/orgs/${org.id}`)).body).toEqual({ organization: org, role: 'owner' })

    const other = await withOrganization({ ...BODY, name: 'Someone Else' })
    for (const path of [`/api/v1/orgs/${org.id}`, '/api/v1/orgs/not-an-id', `/api/v1/orgs/${new mongoose.Types.ObjectId()}`]) {
      const res = await other.client.get(path)
      expect(res.status).toBe(404)
      expect(res.body).toEqual({ message: 'No such organization.', code: 'NOT_FOUND' })
    }
    expect((await other.client.patch(`/api/v1/orgs/${org.id}`, { city: 'Mumbai' })).status).toBe(404)
  })

  it('changes the fields sent, keeping the rest', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Changing Times' })
    const res = await client.patch(`/api/v1/orgs/${org.id}`, { city: ' Navi  Mumbai ', website: '' })
    expect(res.status).toBe(200)
    expect(res.body.organization).toMatchObject({ city: 'Navi Mumbai', website: '', name: 'Changing Times', state: 'Maharashtra' })
    expect((await client.patch(`/api/v1/orgs/${org.id}`, {})).status).toBe(400)
  })

  it('copies a new name onto its roles, which search by it', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Old Loom Trust' })
    const role = await addRole(org.slug, { title: 'Weaving Volunteer' })
    const res = await client.patch(`/api/v1/orgs/${org.id}`, { name: 'New Loom Trust' })
    expect(res.status).toBe(200)
    expect((await Opportunity.findById(role._id).lean()).organizationName).toBe('New Loom Trust')
  })

  it('keeps the path of a website, and no trailing slash on a bare one', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Paths Matter' })
    const withPath = await client.patch(`/api/v1/orgs/${org.id}`, { website: 'Example.org/about-us/' })
    expect(withPath.body.organization.website).toBe('https://example.org/about-us/')
    const bare = await client.patch(`/api/v1/orgs/${org.id}`, { website: 'http://Example.org/' })
    expect(bare.body.organization.website).toBe('http://example.org')
  })

  it('lets a recruiter read but not change it', async () => {
    const { org } = await withOrganization({ ...BODY, name: 'Team Effort' })
    const recruiter = await confirmedAccount(app, { accountType: 'ngo' })
    await Membership.create({ organization: org.id, user: recruiter.user._id, role: 'recruiter' })

    expect((await recruiter.client.get(`/api/v1/orgs/${org.id}`)).body.role).toBe('recruiter')
    const res = await recruiter.client.patch(`/api/v1/orgs/${org.id}`, { city: 'Mumbai' })
    expect(res.status).toBe(403)
    expect(res.body).toEqual({ message: 'Only owners and admins can do this.', code: 'FORBIDDEN' })
  })

  it('can only be read while suspended', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'On Hold' })
    await Organization.updateOne({ _id: org.id }, { status: 'suspended' })
    expect((await client.get(`/api/v1/orgs/${org.id}`)).status).toBe(200)
    const res = await client.patch(`/api/v1/orgs/${org.id}`, { city: 'Mumbai' })
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('ORGANIZATION_NOT_ACTIVE')
  })
})

describe('the richer profile', () => {
  const PROFILE = {
    mission: '  Every child in rural  Maharashtra reads by age eight. ',
    impact: [
      { value: '1,200', label: 'children taught' },
      { value: ' 40+ ', label: ' villages  reached ' },
    ],
    statesServed: ['Maharashtra', 'Karnataka', 'Maharashtra'],
    social: {
      facebook: 'facebook.com/sevashiksha',
      instagram: 'https://www.instagram.com/sevashiksha/',
      linkedin: 'https://in.linkedin.com/company/seva-shiksha',
      x: 'twitter.com/sevashiksha',
      youtube: '',
    },
  }

  it('saves the mission, impact figures, states served and social pages', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Richer Profile Trust' })
    const res = await client.patch(`/api/v1/orgs/${org.id}`, PROFILE)
    expect(res.status).toBe(200)
    expect(res.body.organization).toMatchObject({
      mission: 'Every child in rural Maharashtra reads by age eight.',
      impact: [
        { value: '1,200', label: 'children taught' },
        { value: '40+', label: 'villages reached' },
      ],
      // Without repeats, in the list's order.
      statesServed: ['Karnataka', 'Maharashtra'],
      social: {
        facebook: 'https://facebook.com/sevashiksha',
        instagram: 'https://www.instagram.com/sevashiksha/',
        linkedin: 'https://in.linkedin.com/company/seva-shiksha',
        x: 'https://twitter.com/sevashiksha',
        youtube: '',
      },
      name: 'Richer Profile Trust',
    })

    const cleared = await client.patch(`/api/v1/orgs/${org.id}`, { mission: '', impact: [], statesServed: [], social: {} })
    expect(cleared.body.organization).toMatchObject({
      mission: '',
      impact: [],
      statesServed: [],
      social: { facebook: '', instagram: '', linkedin: '', x: '', youtube: '' },
    })
  })

  it('may be sent when the organization is made', async () => {
    const { org } = await withOrganization({ ...BODY, name: 'Ready From Day One', mission: 'Clean rivers.', statesServed: ['Goa'] })
    expect(org).toMatchObject({ mission: 'Clean rivers.', statesServed: ['Goa'], impact: [] })
  })

  it('names each figure and link that needs fixing', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Needs Fixing' })
    const res = await client.patch(`/api/v1/orgs/${org.id}`, {
      mission: 'x'.repeat(161),
      impact: [
        { value: 'many', label: 'children taught' },
        { value: '1,234,567,890,123', label: 'a' },
      ],
      statesServed: ['Atlantis'],
      social: { facebook: 'https://example.org/sevashiksha', instagram: 'instagram.com', youtube: 'ftp://youtube.com/x' },
    })
    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({
      mission: 'Keep the mission to 160 characters.',
      'impact.0.value': 'Enter the figure, such as 1,200 or 40+.',
      'impact.1.value': 'Keep the figure to 12 characters, such as 1,200 or 40+.',
      'impact.1.label': 'Say what the figure counts, such as children taught.',
      'statesServed.0': 'Pick states and union territories of India from the list.',
      'social.facebook': 'Enter your Facebook page’s address, such as https://facebook.com/yourngo.',
      'social.instagram': 'Enter your Instagram page’s address, such as https://instagram.com/yourngo.',
      'social.youtube': 'Enter your YouTube page’s address, such as https://youtube.com/@yourngo.',
    })
  })

  it('takes at most four figures, and only the known networks', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Within Limits' })
    const figure = { value: '10', label: 'schools' }
    const tooMany = await client.patch(`/api/v1/orgs/${org.id}`, { impact: Array(5).fill(figure) })
    expect(tooMany.body.fields).toEqual({ impact: 'Add up to 4 impact figures.' })
    const unknown = await client.patch(`/api/v1/orgs/${org.id}`, { social: { tiktok: 'https://tiktok.com/@seva' } })
    expect(unknown.body.fields).toEqual({ 'social.tiktok': 'Unknown field "tiktok".' })
    const notFake = await client.patch(`/api/v1/orgs/${org.id}`, { social: { facebook: 'https://facebook.com.evil.example/seva' } })
    expect(notFake.body.fields).toHaveProperty('social.facebook')
  })
})

describe('the logo', () => {
  it('stores a PNG, JPG or WebP and links to it for five minutes', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Logo Lovers' })
    const res = await client.upload(`/api/v1/orgs/${org.id}/logo`, PNG, { name: 'our logo.png', type: 'image/png', method: 'put' })
    expect(res.status).toBe(200)
    expect(res.body.organization.logo).toMatchObject({ name: 'our logo.png', contentType: 'image/png', size: PNG.length })

    const link = await client.get(`/api/v1/files/${res.body.organization.logo.id}/link`)
    expect(link.status).toBe(200)
    expect(link.headers['cache-control']).toBe('no-store')
    const file = await request(app).get(link.body.url)
    expect(file.status).toBe(200)
    expect(file.headers['content-type']).toBe('image/png')
    expect(file.headers['content-disposition']).toMatch(/^inline; filename="our logo.png"/)
    expect(Buffer.from(file.body).equals(PNG)).toBe(true)

    for (const [bytes, type] of [
      [JPEG, 'image/jpeg'],
      [WEBP, 'image/webp'],
    ]) {
      const replaced = await client.upload(`/api/v1/orgs/${org.id}/logo`, bytes, { name: 'logo', type, method: 'put' })
      expect(replaced.body.organization.logo.contentType).toBe(type)
    }
    // Replaced logos are deleted from storage and from the files collection.
    expect(await File.countDocuments({ organization: org.id, purpose: 'logo' })).toBe(1)
  })

  it('judges the type by the bytes, not the name or header', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Sneaky Files' })
    const res = await client.upload(`/api/v1/orgs/${org.id}/logo`, Buffer.from('<svg onload="alert(1)"></svg>   '), {
      name: 'logo.png',
      type: 'image/png',
      method: 'put',
    })
    expect(res.status).toBe(415)
    expect(res.body).toEqual({
      message: 'This file is not a PNG, JPG or WebP. Choose a PNG, JPG or WebP file.',
      code: 'UNSUPPORTED_FILE_TYPE',
    })
  })

  it('refuses a logo over 1 MB, and an empty upload', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Big Pictures' })
    const big = await client.upload(`/api/v1/orgs/${org.id}/logo`, sized(PNG, MB + 1), { type: 'image/png', method: 'put' })
    expect(big.status).toBe(413)
    expect(big.body).toEqual({ message: 'This file is larger than 1 MB. Choose a smaller one.', code: 'FILE_TOO_LARGE' })

    const empty = await client.upload(`/api/v1/orgs/${org.id}/logo`, Buffer.alloc(0), { type: 'image/png', method: 'put' })
    expect(empty.status).toBe(400)
    expect(empty.body.code).toBe('FILE_MISSING')
  })

  it('removes the logo', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Plain Look' })
    await client.upload(`/api/v1/orgs/${org.id}/logo`, PNG, { type: 'image/png', method: 'put' })
    const res = await client.delete(`/api/v1/orgs/${org.id}/logo`)
    expect(res.status).toBe(200)
    expect(res.body.organization.logo).toBeNull()
    expect(await File.countDocuments({ organization: org.id })).toBe(0)
  })

  it('links files only for members of their organization', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Guarded Files' })
    const uploaded = await client.upload(`/api/v1/orgs/${org.id}/logo`, PNG, { type: 'image/png', method: 'put' })
    const fileId = uploaded.body.organization.logo.id

    const opened = await client.get(`/api/v1/files/${fileId}/open`)
    expect(opened.status).toBe(302)
    expect(opened.headers.location).toMatch(/^\/api\/v1\/files\/local\//)
    expect((await request(app).get(opened.headers.location)).headers['content-type']).toBe('image/png')

    const other = await confirmedAccount(app, { accountType: 'ngo' })
    expect((await other.client.get(`/api/v1/files/${fileId}/link`)).status).toBe(404)
    expect((await other.client.get(`/api/v1/files/${fileId}/open`)).status).toBe(404)
    expect((await request(app).get(`/api/v1/files/${fileId}/link`)).status).toBe(401)
    expect((await request(app).get('/api/v1/files/local/made-up')).status).toBe(404)
  })
})

describe('verification', () => {
  const verification = (org) => `/api/v1/orgs/${org.id}/verification`

  it('shows the expected Darpan ID format and saves nothing for a wrong one (N-02)', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Format Check' })
    const res = await client.put(verification(org), { darpanId: 'MH-2019-123', registrationNumber: 'E-1234 (PUN)' })
    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({
      darpanId: 'Enter the Darpan ID as two letters, the year and seven digits, such as MH/2019/0123456.',
    })
    const saved = await Organization.findById(org.id).lean()
    expect(saved.verification).toMatchObject({ darpanId: null, registrationNumber: null, status: 'unsubmitted' })
  })

  it('saves the details as a draft, in capitals without spaces', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Draft Details' })
    const res = await client.put(verification(org), { darpanId: ' mh / 2019 / 0123456 ', registrationNumber: ' E-1234  (PUN) ' })
    expect(res.status).toBe(200)
    expect(res.body.organization.verification).toMatchObject({
      darpanId: 'MH/2019/0123456',
      registrationNumber: 'E-1234 (PUN)',
      status: 'unsubmitted',
    })
  })

  it('adds and removes documents of each kind', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Paper Trail' })
    const added = await client.upload(`${verification(org)}/documents?kind=registration`, PDF, {
      name: 'Registration certificate.pdf',
      type: 'application/pdf',
    })
    expect(added.status).toBe(201)
    const [document] = added.body.organization.verification.documents
    expect(document).toMatchObject({ kind: 'registration', file: { name: 'Registration certificate.pdf', contentType: 'application/pdf' } })

    const file = await request(app).get((await client.get(`/api/v1/files/${document.file.id}/link`)).body.url)
    expect(file.headers['content-disposition']).toMatch(/^attachment; filename="Registration certificate.pdf"/)

    expect((await client.upload(`${verification(org)}/documents?kind=80g`, JPEG, { type: 'image/jpeg' })).status).toBe(201)
    expect((await client.upload(`${verification(org)}/documents?kind=gst`, PDF, { type: 'application/pdf' })).body.fields).toEqual({
      kind: 'Unknown document kind. Use one of: registration, 12a, 12ab, 80g, csr1, fcra, other.',
    })
    expect((await client.upload(`${verification(org)}/documents?kind=other`, WEBP, { type: 'image/webp' })).status).toBe(415)

    const removed = await client.delete(`${verification(org)}/documents/${document.file.id}`)
    expect(removed.status).toBe(200)
    expect(removed.body.organization.verification.documents.map((item) => item.kind)).toEqual(['80g'])
    expect(await File.exists({ _id: document.file.id })).toBeNull()
    expect((await client.delete(`${verification(org)}/documents/${document.file.id}`)).status).toBe(404)
  })

  it('refuses a document over 10 MB, and a ninth document', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Too Much Paper' })
    const big = await client.upload(`${verification(org)}/documents?kind=other`, sized(PDF, 10 * MB + 1), { type: 'application/pdf' })
    expect(big.status).toBe(413)
    expect(big.body.message).toBe('This file is larger than 10 MB. Choose a smaller one.')

    for (let n = 0; n < 8; n += 1) {
      expect((await client.upload(`${verification(org)}/documents?kind=other`, PDF, { type: 'application/pdf' })).status).toBe(201)
    }
    const ninth = await client.upload(`${verification(org)}/documents?kind=other`, PDF, { type: 'application/pdf' })
    expect(ninth.status).toBe(409)
    expect(ninth.body.code).toBe('TOO_MANY_DOCUMENTS')
    expect(await File.countDocuments({ organization: org.id })).toBe(8)
  })

  it('needs the Darpan ID, registration number and certificate to submit', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Not Yet Ready' })
    const res = await client.post(`${verification(org)}/submit`)
    expect(res.status).toBe(400)
    expect(res.body.fields).toEqual({
      darpanId: 'Enter your NGO Darpan ID.',
      registrationNumber: 'Enter your registration number.',
      documents: 'Upload your registration certificate.',
    })
  })

  it('submits for review and then locks the details', async () => {
    const { client, org } = await withOrganization({ ...BODY, name: 'Ready Now' })
    await client.put(verification(org), { darpanId: 'MH/2019/7654321', registrationNumber: 'E-9999 (PUN)' })
    await client.upload(`${verification(org)}/documents?kind=registration`, PDF, { type: 'application/pdf' })

    const res = await client.post(`${verification(org)}/submit`)
    expect(res.status).toBe(200)
    expect(res.body.organization.verification.status).toBe('pending')
    expect(Date.parse(res.body.organization.verification.submittedAt)).toBeGreaterThan(Date.now() - 60_000)

    for (const locked of [
      await client.put(verification(org), { darpanId: 'MH/2019/0000001', registrationNumber: 'X' }),
      await client.upload(`${verification(org)}/documents?kind=80g`, PDF, { type: 'application/pdf' }),
      await client.post(`${verification(org)}/submit`),
    ]) {
      expect(locked.status).toBe(409)
      expect(locked.body.code).toBe('VERIFICATION_LOCKED')
    }
  })

  it('flags a Darpan ID already used elsewhere for the moderator, without telling the NGO (N-03)', async () => {
    const first = await withOrganization({ ...BODY, name: 'First Claim' })
    await first.client.put(verification(first.org), { darpanId: 'KA/2015/1111111', registrationNumber: 'BLR-1' })

    const second = await withOrganization({ ...BODY, name: 'Second Claim' })
    await second.client.put(verification(second.org), { darpanId: 'KA/2015/1111111', registrationNumber: 'BLR-2' })
    await second.client.upload(`${verification(second.org)}/documents?kind=registration`, PDF, { type: 'application/pdf' })
    const res = await second.client.post(`${verification(second.org)}/submit`)

    expect(res.status).toBe(200)
    expect(res.body.organization.verification.status).toBe('pending')
    expect(JSON.stringify(res.body)).not.toMatch(/duplicate/i)
    const saved = await Organization.findById(second.org.id).lean()
    expect(saved.verification.possibleDuplicates.map(String)).toEqual([first.org.id])
  })

  it('keeps every stored file in its organization folder', async () => {
    const keys = [...memoryObjects().keys()]
    expect(keys.length).toBeGreaterThan(0)
    for (const key of keys) expect(key).toMatch(/^(logo|verification)\/[0-9a-f]{24}\/[0-9a-f-]{36}$/)
  })
})
