// GET /api/v1/me/recommendations: "Roles for you" on the talent home (docs/MVP_SPEC.md, A2 and T-04).
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import Job from '../src/models/Job.js'
import Ngo from '../src/models/Ngo.js'
import { jobs as sampleJobs } from '../src/seed/jobs.js'
import { loadSampleData } from '../src/seed/sampleData.js'
import { AUTH, browser, createAuthApp, lastEmailTo, linkIn } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

const PATH = '/api/v1/me/recommendations'
const DAY_MS = 24 * 60 * 60 * 1000

let app

beforeAll(async () => {
  app = createAuthApp()
  await loadSampleData()

  // Two volunteer roles in Education that must never be suggested: one closed, one past its deadline.
  const ngo = await Ngo.findOne({ slug: 'vidya-deep' })
  const base = {
    ngo: ngo._id,
    category: 'education',
    type: 'volunteer',
    commitment: 'flexible',
    mode: 'remote',
    summary: 'A role that should never be suggested.',
  }
  await Job.create([
    { ...base, title: 'Closed Reading Buddy', slug: 'closed-reading-buddy', status: 'closed', deadline: new Date(Date.now() + 30 * DAY_MS) },
    { ...base, title: 'Expired Reading Buddy', slug: 'expired-reading-buddy', deadline: new Date(Date.now() - DAY_MS) },
  ])
})

let count = 0

/** A confirmed account, signed in on the returned client. */
async function signedIn(accountType = 'talent') {
  count += 1
  const email = `roles-${count}@test.example`
  const client = browser(app)
  await client.post(`${AUTH}/sign-up/email`, {
    name: 'Asha Rao',
    email,
    password: 'woven threads 2027',
    accountType,
    ageConfirmed: true,
    acceptedTerms: true,
  })
  expect((await client.get(linkIn(lastEmailTo(email)))).status).toBe(302)
  return client
}

const newestFirst = (items) => items.map((job) => new Date(job.postedAt).getTime())

describe('GET /api/v1/me/recommendations', () => {
  it('T-04: lists open volunteer roles in the person’s causes, newest first', async () => {
    const client = await signedIn()
    await client.put('/api/v1/me/profile', { causes: ['education', 'healthcare'], intents: ['volunteer'] })

    const res = await client.get(PATH)

    const expected = sampleJobs.filter(
      (job) => ['education', 'healthcare'].includes(job.category) && job.type === 'volunteer',
    )
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body.filters).toEqual({ causes: ['education', 'healthcare'], type: 'volunteer' })
    expect(res.body.total).toBe(expected.length)
    expect(res.body.items.map((job) => job.title).sort()).toEqual(expected.map((job) => job.title).sort())
    expect(newestFirst(res.body.items)).toEqual([...newestFirst(res.body.items)].sort((a, b) => b - a))
    for (const job of res.body.items) {
      expect(job).not.toHaveProperty('description')
      expect(job.ngo).toMatchObject({ name: expect.any(String), slug: expect.any(String) })
    }
  })

  it('shows at most six, and counts the rest', async () => {
    const client = await signedIn()

    const res = await client.get(PATH)

    expect(res.body.items).toHaveLength(6)
    expect(res.body.total).toBe(sampleJobs.length)
    expect(res.body.filters).toEqual({ causes: [], type: null })
  })

  it('counts both kinds of role when someone wants paid work and volunteering', async () => {
    const client = await signedIn()
    await client.put('/api/v1/me/profile', { causes: ['rural-development'], intents: ['job', 'volunteer'] })

    const res = await client.get(PATH)

    expect(res.body.filters).toEqual({ causes: ['rural-development'], type: null })
    expect(res.body.total).toBe(sampleJobs.filter((job) => job.category === 'rural-development').length)
  })

  it('gives an empty list when nothing open matches', async () => {
    const client = await signedIn()
    await client.put('/api/v1/me/profile', { causes: ['rural-development'], intents: ['volunteer'] })

    const res = await client.get(PATH)

    expect(res.body).toEqual({ items: [], total: 0, filters: { causes: ['rural-development'], type: 'volunteer' } })
  })

  it('is only for job seekers and volunteers', async () => {
    expect((await request(app).get(PATH)).status).toBe(401)

    const res = await (await signedIn('ngo')).get(PATH)
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('WRONG_ACCOUNT_TYPE')
  })
})
