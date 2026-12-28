// The public NGO directory and profiles, against the sample data in an in-memory database.
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { SAMPLE_CREATOR_ID } from '../src/constants/organizations.js'
import File from '../src/models/File.js'
import Membership from '../src/models/Membership.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { opportunities as sampleRoles } from '../src/seed/opportunities.js'
import { organizations as sampleNgos } from '../src/seed/organizations.js'
import { loadSampleData } from '../src/seed/sampleData.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { PNG } from './helpers/files.js'
import { DAY_MS, addRole } from './helpers/roles.js'

useTestDatabase()

const BODY = {
  name: 'Seva Shiksha Trust',
  legalType: 'trust',
  description: 'We run evening learning centres for first-generation learners in Pune.',
  email: 'contact@sevashiksha.org',
  phone: '+91 98765 43210',
  city: 'Pune',
  state: 'Maharashtra',
  causes: ['education'],
}
const CARD_KEYS = ['badges', 'causes', 'city', 'description', 'logoUrl', 'mission', 'name', 'openRoles', 'sdgs', 'slug', 'state']

let app
const list = (query = '') => request(app).get(`/api/v1/ngos${query}`)
const profile = (slug) => request(app).get(`/api/v1/ngos/${slug}`)
const slugsOf = (res) => res.body.items.map((item) => item.slug)
const rolesFor = (key) => sampleRoles.filter((role) => role.organization === key).length

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Organization.init(), Membership.init(), File.init()])
  await loadSampleData()
})

/** A confirmed NGO account with a new organization: { client, org } (org as its members see it). */
async function withOrganization(name) {
  const account = await confirmedAccount(app, { accountType: 'ngo' })
  const res = await account.client.post('/api/v1/orgs', { ...BODY, name })
  expect(res.status).toBe(201)
  return { ...account, org: res.body.organization }
}

const setVerification = (org, status) => Organization.updateOne({ _id: org.id }, { 'verification.status': status })
const setStatus = (org, status) => Organization.updateOne({ _id: org.id }, { status })

describe('GET /api/v1/ngos', () => {
  it('lists the verified NGOs by name, 12 to a page, with their open roles', async () => {
    const res = await list()
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ total: sampleNgos.length, page: 1, pages: 1, limit: 12 })

    const names = res.body.items.map((item) => item.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })))
    for (const item of res.body.items) {
      expect(Object.keys(item).sort()).toEqual(CARD_KEYS)
      expect(item.openRoles).toBe(rolesFor(item.slug))
    }

    const vidya = res.body.items.find((item) => item.slug === 'vidya-deep')
    expect(vidya).toMatchObject({
      name: 'Vidya Deep Collective',
      city: 'Pune',
      state: 'Maharashtra',
      causes: ['education'],
      badges: ['12a', '80g'],
      logoUrl: null,
    })
    expect(vidya.mission).toMatch(/reads and counts/)
  })

  it('filters by cause, by state (where it is based or works) and by words', async () => {
    expect(slugsOf(await list('?category=environment')).sort()).toEqual(['hariyali-roots', 'swachh-kinara'])
    expect((await list('?category=environment&category=animal-welfare')).body.total).toBe(3)
    expect(slugsOf(await list('?state=Maharashtra')).sort()).toEqual(['gaon-sparsh', 'vidya-deep'])
    // Neev is based in Jharkhand and also works in Odisha.
    expect(slugsOf(await list('?state=Odisha')).sort()).toEqual(['neev', 'rahat'])
    expect(slugsOf(await list('?state=Puducherry'))).toEqual(['swachh-kinara'])
    expect(slugsOf(await list('?q=forest%20BENGALURU'))).toEqual(['hariyali-roots'])
    expect(slugsOf(await list('?q=pune&category=education'))).toEqual(['vidya-deep'])
    expect((await list('?q=zzzz')).body).toMatchObject({ items: [], total: 0, pages: 1 })
    // An empty value means no filter.
    expect((await list('?q=&category=&state=')).body.total).toBe(sampleNgos.length)
  })

  it('pages through the list', async () => {
    const res = await list('?limit=5&page=3')
    expect(res.body).toMatchObject({ total: sampleNgos.length, page: 3, pages: 3, limit: 5 })
    expect(res.body.items).toHaveLength(sampleNgos.length - 10)
  })

  it('refuses unknown filters with 400', async () => {
    for (const query of ['?state=Narnia', '?category=space', '?sort=name', '?page=0']) {
      const res = await list(query)
      expect(res.status, query).toBe(400)
      expect(res.body.code).toBe('VALIDATION_FAILED')
    }
  })
})

describe('GET /api/v1/ngos/:slug', () => {
  it('shows the public profile and its open roles, newest first, without the staff contact', async () => {
    // A closed role and one past its deadline stay out.
    await addRole('sehat-saathi', { title: 'Closed Helper', status: 'closed', listed: false })
    await addRole('sehat-saathi', { title: 'Expired Helper', deadline: new Date(Date.now() - DAY_MS) })

    const res = await profile('sehat-saathi')
    expect(res.status).toBe(200)
    expect(res.body.ngo).toMatchObject({
      slug: 'sehat-saathi',
      name: 'Sehat Saathi Health Trust',
      legalType: 'trust',
      foundedYear: 2011,
      statesServed: ['Uttar Pradesh'],
      badges: ['12a', '80g', 'fcra'],
      website: '',
      social: { facebook: '', instagram: '', linkedin: '', x: '', youtube: '' },
      openRoles: rolesFor('sehat-saathi'),
    })
    expect(res.body.ngo.impact).toContainEqual({ value: '24/7', label: 'mental health helpline' })
    for (const hidden of ['email', 'phone', 'verification', 'createdBy', 'status', '_id']) {
      expect(res.body.ngo, hidden).not.toHaveProperty(hidden)
    }

    const { roles } = res.body
    expect(roles).toHaveLength(rolesFor('sehat-saathi'))
    expect(roles.every((role) => role.organization.slug === 'sehat-saathi')).toBe(true)
    const published = roles.map((role) => new Date(role.publishedAt).getTime())
    expect(published).toEqual([...published].sort((a, b) => b - a))
  })

  it('answers 404 NGO_NOT_FOUND for an address with no profile', async () => {
    for (const slug of ['nobody-here', 'Bad_Slug', '%20']) {
      const res = await profile(slug)
      expect(res.status, slug).toBe(404)
      expect(res.body).toEqual({ message: 'There is no NGO profile at this address.', code: 'NGO_NOT_FOUND' })
    }
  })
})

describe('who has a public profile', () => {
  it('shows an NGO only while it is verified and active', async () => {
    const { org } = await withOrganization('Aarohan Learning Trust')
    const listed = async () => slugsOf(await list('?q=aarohan'))

    // Unsubmitted, then waiting for review.
    expect(await listed()).toEqual([])
    expect((await profile(org.slug)).status).toBe(404)
    await setVerification(org, 'pending')
    expect(await listed()).toEqual([])

    await setVerification(org, 'verified')
    expect(await listed()).toEqual([org.slug])
    const res = await profile(org.slug)
    expect(res.status).toBe(200)
    // It has posted nothing yet.
    expect(res.body).toMatchObject({ ngo: { name: 'Aarohan Learning Trust', openRoles: 0 }, roles: [] })

    await setStatus(org, 'suspended')
    expect(await listed()).toEqual([])
    expect((await profile(org.slug)).status).toBe(404)

    await setStatus(org, 'active')
    await setVerification(org, 'rejected')
    expect(await listed()).toEqual([])
  })

  it('opens the logo of a public NGO for anyone, and of no other', async () => {
    const { client, org } = await withOrganization('Logo Weavers')
    await client.upload(`/api/v1/orgs/${org.id}/logo`, PNG, { name: 'logo.png', type: 'image/png', method: 'put' })
    expect((await request(app).get(`/api/v1/ngos/${org.slug}/logo`)).status).toBe(404)

    await setVerification(org, 'verified')
    const card = (await list('?q=weavers')).body.items[0]
    expect(card.logoUrl).toBe(`/api/v1/ngos/${org.slug}/logo`)

    const res = await request(app).get(card.logoUrl)
    expect(res.status).toBe(302)
    expect(res.headers['cache-control']).toBe('public, max-age=240')
    const file = await request(app).get(res.headers.location)
    expect(file.status).toBe(200)
    expect(file.headers['content-type']).toBe('image/png')

    // The sample NGOs have no logo.
    expect((await request(app).get('/api/v1/ngos/vidya-deep/logo')).status).toBe(404)
    await setStatus(org, 'closed')
    expect((await request(app).get(card.logoUrl)).status).toBe(404)
  })
})

describe('a role page and its NGO', () => {
  it('says whether the NGO has a public profile', async () => {
    const role = await addRole('rahat', { title: 'Relief Volunteer' })
    const ngoOfRole = async () => (await request(app).get(`/api/v1/opportunities/${role.slug}`)).body.opportunity.organization

    expect(await ngoOfRole()).toMatchObject({ slug: 'rahat', profile: true })
    // A closed role of an NGO that has closed too still shows, without the profile link.
    await Opportunity.updateOne({ _id: role._id }, { status: 'closed', listed: false, closedAt: new Date(), closedReason: 'ngo' })
    await Organization.updateOne({ slug: 'rahat' }, { status: 'closed' })
    expect((await ngoOfRole()).profile).toBe(false)
    await Organization.updateOne({ slug: 'rahat' }, { status: 'active' })
  })
})

describe('the sample organizations', () => {
  it('are replaced by the seed, which leaves real organizations and their roles alone', async () => {
    const { org, user } = await withOrganization('Seed Survivors')
    const realRole = await addRole(org.slug, { title: 'Real Role', createdBy: user._id })
    // A real organization that has taken a sample NGO's slug keeps it, and gets none of its roles.
    await Organization.deleteOne({ slug: 'neev', createdBy: SAMPLE_CREATOR_ID })
    const taker = await Organization.create({ ...BODY, name: 'Neev', slug: 'neev', createdBy: org.id })
    // Where roles and NGOs lived before they moved to organizations.
    await mongoose.connection.db.collection('jobs').insertOne({ title: 'Old' })
    await mongoose.connection.db.collection('ngos').insertOne({ name: 'Old' })

    const counts = await loadSampleData()
    expect(counts).toEqual({ organizations: sampleNgos.length - 1, opportunities: sampleRoles.length - rolesFor('neev') })
    expect(await Organization.countDocuments({ createdBy: SAMPLE_CREATOR_ID })).toBe(sampleNgos.length - 1)
    expect(await Organization.exists({ _id: org.id })).toBeTruthy()
    expect(await Opportunity.exists({ _id: realRole._id })).toBeTruthy()
    const collections = (await mongoose.connection.db.listCollections().toArray()).map((collection) => collection.name)
    expect(collections).not.toContain('jobs')
    expect(collections).not.toContain('ngos')

    await Organization.updateOne({ _id: taker._id }, { 'verification.status': 'verified' })
    const res = await profile('neev')
    expect(res.body).toMatchObject({ ngo: { name: 'Neev', openRoles: 0 }, roles: [] })
  })
})
