// The jobs endpoints against the sample data, in an in-memory database.
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import Job from '../src/models/Job.js'
import Ngo from '../src/models/Ngo.js'
import { jobs as sampleJobs } from '../src/seed/jobs.js'
import { loadSampleData } from '../src/seed/sampleData.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

const app = createApp()
const DAY_MS = 24 * 60 * 60 * 1000
const list = (query = '') => request(app).get(`/api/v1/jobs${query}`)

beforeAll(async () => {
  await loadSampleData()

  // Two roles the listing must never show: one closed (in a city no open role is in), one past its deadline.
  const ngo = await Ngo.findOne({ slug: 'vidya-deep' })
  const base = {
    ngo: ngo._id,
    category: 'education',
    type: 'volunteer',
    commitment: 'flexible',
    mode: 'remote',
    summary: 'A role that should stay hidden from the listing.',
  }
  await Job.create([
    {
      ...base,
      title: 'Closed Reading Buddy',
      slug: 'closed-reading-buddy',
      status: 'closed',
      mode: 'on-site',
      location: { city: 'Shillong', state: 'Meghalaya' },
      deadline: new Date(Date.now() + 10 * DAY_MS),
    },
    { ...base, title: 'Expired Reading Buddy', slug: 'expired-reading-buddy', deadline: new Date(Date.now() - DAY_MS) },
  ])
})

describe('GET /api/v1/jobs', () => {
  it('lists open roles, 12 to a page, newest first', async () => {
    const res = await list()
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ total: sampleJobs.length, page: 1, pages: 2, limit: 12 })
    expect(res.body.items).toHaveLength(12)

    const posted = res.body.items.map((job) => new Date(job.postedAt).getTime())
    expect(posted).toEqual([...posted].sort((a, b) => b - a))
  })

  it('never lists closed or expired roles', async () => {
    const res = await list('?limit=48')
    const slugs = res.body.items.map((job) => job.slug)
    expect(slugs).not.toContain('closed-reading-buddy')
    expect(slugs).not.toContain('expired-reading-buddy')
  })

  it('sends short cards with a short NGO', async () => {
    const [job] = (await list('?limit=1')).body.items
    expect(job).not.toHaveProperty('description')
    expect(job).not.toHaveProperty('responsibilities')
    expect(Object.keys(job.ngo).sort()).toEqual(['_id', 'city', 'name', 'slug', 'state', 'verified'])
  })

  it('sorts by closing date', async () => {
    const res = await list('?sort=closing&limit=48')
    const deadlines = res.body.items.map((job) => new Date(job.deadline).getTime())
    expect(deadlines).toEqual([...deadlines].sort((a, b) => a - b))
  })

  it.each([
    ['category', 'education'],
    ['type', 'volunteer'],
    ['mode', 'remote'],
  ])('filters by %s', async (field, value) => {
    const res = await list(`?${field}=${value}&limit=48`)
    expect(res.body.total).toBe(sampleJobs.filter((job) => job[field] === value).length)
    expect(res.body.items.every((job) => job[field] === value)).toBe(true)
  })

  it('filters by several causes at once, each repeated in the query', async () => {
    const res = await list('?category=education&category=healthcare&type=volunteer&limit=48')
    const expected = sampleJobs.filter(
      (job) => ['education', 'healthcare'].includes(job.category) && job.type === 'volunteer',
    )
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(expected.length)
    expect(res.body.items.map((job) => job.title).sort()).toEqual(expected.map((job) => job.title).sort())
  })

  it('treats an empty value as no filter', async () => {
    const res = await list('?category=&type=')
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(sampleJobs.length)
  })

  it('pages through the results', async () => {
    const res = await list('?limit=5&page=2')
    expect(res.body).toMatchObject({ page: 2, pages: Math.ceil(sampleJobs.length / 5), limit: 5 })
    expect(res.body.items).toHaveLength(5)
  })

  it('returns an empty page past the end', async () => {
    const res = await list('?page=50')
    expect(res.status).toBe(200)
    expect(res.body.items).toEqual([])
  })
})

describe('GET /api/v1/jobs city filter', () => {
  const inCity = (city) => sampleJobs.filter((job) => job.location?.city === city)

  it.each(['Bhopal', 'bhopal', 'BHOPAL', '  Bhopal  '])('finds the roles in Bhopal for %j', async (city) => {
    const res = await list(`?city=${encodeURIComponent(city)}&limit=48`)
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(inCity('Bhopal').length)
    expect(res.body.total).toBeGreaterThan(0)
    expect(res.body.items.every((job) => job.location.city === 'Bhopal')).toBe(true)
  })

  it('needs the whole name: "Bho" finds nothing', async () => {
    const res = await list('?city=Bho')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ items: [], total: 0, pages: 1 })
  })

  it('works with the other filters', async () => {
    const res = await list('?city=Nashik&category=rural-development&limit=48')
    const expected = inCity('Nashik').filter((job) => job.category === 'rural-development')
    expect(res.body.items.map((job) => job.title).sort()).toEqual(expected.map((job) => job.title).sort())
  })

  it('never lists a closed role in its city', async () => {
    const res = await list('?city=Shillong')
    expect(res.body.total).toBe(0)
  })

  it('treats regex characters as plain text', async () => {
    const res = await list(`?city=${encodeURIComponent('.*')}`)
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(0)
  })

  it('treats an empty city as no filter', async () => {
    const res = await list('?city=')
    expect(res.body.total).toBe(sampleJobs.length)
  })

  it.each([
    ['a name over 60 characters', `?city=${'a'.repeat(61)}`],
    ['two cities', '?city=Pune&city=Jaipur'],
  ])('refuses %s with 400', async (_case, query) => {
    const res = await list(query)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields.city).toMatch(/single city name of up to 60 characters/)
  })
})

describe('GET /api/v1/jobs/cities', () => {
  it('lists each city with an open role once, A to Z', async () => {
    const res = await request(app).get('/api/v1/jobs/cities')
    expect(res.status).toBe(200)
    const expected = [...new Set(sampleJobs.map((job) => job.location?.city).filter(Boolean))].sort()
    expect(res.body).toEqual({ cities: expected })
  })

  it('leaves out cities that only closed or expired roles are in', async () => {
    const res = await request(app).get('/api/v1/jobs/cities')
    expect(res.body.cities).not.toContain('Shillong')
  })
})

describe('GET /api/v1/jobs search', () => {
  const titles = (res) => res.body.items.map((job) => job.title)

  it('matches word forms: "teachers" finds teaching roles', async () => {
    const res = await list('?q=teachers')
    expect(titles(res)).toContain('Mathematics Teaching Fellow')
  })

  it('needs every word: "teaching pune" finds the Pune fellowship only where both match', async () => {
    const res = await list('?q=teaching%20pune')
    expect(titles(res)).toContain('Mathematics Teaching Fellow')
    for (const job of res.body.items) {
      expect(JSON.stringify(job)).toMatch(/pune/i)
    }
  })

  it('matches from the start of a word: "art" does not match "part-time"', async () => {
    const res = await list('?q=art&limit=48')
    expect(titles(res)).toContain('After-school Art Mentor')
    for (const job of res.body.items) {
      const text = [job.title, job.summary, ...job.skills, job.ngo.name, job.location?.city ?? ''].join(' ')
      expect(text).toMatch(/\bart/i)
    }
  })

  it('finds roles by NGO name', async () => {
    const res = await list('?q=vidya')
    expect(res.body.total).toBeGreaterThan(0)
    expect(res.body.items.every((job) => job.ngo.slug === 'vidya-deep')).toBe(true)
  })

  it('treats regex characters as plain text', async () => {
    const res = await list(`?q=${encodeURIComponent('.* (a+)+ [')}`)
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(0)
  })

  it('returns no results, with one page, for an unknown word', async () => {
    const res = await list('?q=zzzzqx')
    expect(res.body).toMatchObject({ items: [], total: 0, pages: 1 })
  })
})

describe('GET /api/v1/jobs/:slug', () => {
  it('returns the full role with its NGO and up to three related roles in the same cause', async () => {
    const { slug } = await Job.findOne({ title: 'Mathematics Teaching Fellow' }).lean()
    const res = await request(app).get(`/api/v1/jobs/${slug}`)

    expect(res.status).toBe(200)
    expect(res.body.job).toMatchObject({ slug, title: 'Mathematics Teaching Fellow' })
    expect(res.body.job.responsibilities.length).toBeGreaterThan(0)
    expect(res.body.job.ngo).toMatchObject({ slug: 'vidya-deep', description: expect.any(String) })

    expect(res.body.related.length).toBeGreaterThan(0)
    expect(res.body.related.length).toBeLessThanOrEqual(3)
    for (const job of res.body.related) {
      expect(job.category).toBe('education')
      expect(job.slug).not.toBe(slug)
      expect(job.slug).not.toBe('closed-reading-buddy')
    }
  })

  it('still shows a closed role, so old links work', async () => {
    const res = await request(app).get('/api/v1/jobs/closed-reading-buddy')
    expect(res.status).toBe(200)
    expect(res.body.job.status).toBe('closed')
  })

  it.each(['no-such-role', 'Not_A_Slug'])('answers 404 NOT_FOUND for %s', async (slug) => {
    const res = await request(app).get(`/api/v1/jobs/${slug}`)
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Job not found.', code: 'NOT_FOUND' })
  })
})
