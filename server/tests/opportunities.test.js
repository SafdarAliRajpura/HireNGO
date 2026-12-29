// The opportunities endpoints against the sample data, in an in-memory database.
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import { opportunities as sampleRoles } from '../src/seed/opportunities.js'
import { loadSampleData } from '../src/seed/sampleData.js'
import { useTestDatabase } from './helpers/database.js'
import { DAY_MS, addRole } from './helpers/roles.js'

useTestDatabase()

const app = createApp()
const list = (query = '') => request(app).get(`/api/v1/opportunities${query}`)
const page = (slug) => request(app).get(`/api/v1/opportunities/${slug}`)

// Roles the listing must never show, and whether their own page shows.
const HIDDEN = [
  // Closed, in a city no open role is in. Its page still shows.
  {
    title: 'Closed Reading Buddy',
    status: 'closed',
    listed: false,
    closedReason: 'filled',
    closedAt: new Date(),
    mode: 'on-site',
    location: { city: 'Shillong', state: 'Meghalaya' },
  },
  // Listed, but past its deadline. Its page shows that it has closed.
  { title: 'Expired Reading Buddy', deadline: new Date(Date.now() - DAY_MS) },
  // Never published. No page.
  { title: 'Draft Reading Buddy', status: 'draft', listed: false, publishedAt: null },
  { title: 'Reviewed Reading Buddy', status: 'in_review', listed: false, publishedAt: null },
  // Open, but its organization is not verified any more. No page.
  { title: 'Unlisted Reading Buddy', listed: false },
]

beforeAll(async () => {
  await loadSampleData()
  for (const fields of HIDDEN) await addRole('vidya-deep', fields)
})

describe('GET /api/v1/opportunities', () => {
  it('lists open roles, 12 to a page, newest first', async () => {
    const res = await list()
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ total: sampleRoles.length, page: 1, pages: Math.ceil(sampleRoles.length / 12), limit: 12 })
    expect(res.body.items).toHaveLength(12)

    const published = res.body.items.map((job) => new Date(job.publishedAt).getTime())
    expect(published).toEqual([...published].sort((a, b) => b - a))
  })

  it('never lists closed, expired, draft, in-review or unlisted roles', async () => {
    const res = await list('?limit=48')
    const titles = res.body.items.map((job) => job.title)
    for (const { title } of HIDDEN) expect(titles).not.toContain(title)
  })

  it('sends short cards with a short organization, and nothing internal', async () => {
    const [job] = (await list('?limit=1')).body.items
    for (const field of ['description', 'responsibilities', 'applyEmail', 'listed', 'organizationName', 'createdBy']) {
      expect(job).not.toHaveProperty(field)
    }
    expect(Object.keys(job.organization).sort()).toEqual(['city', 'name', 'slug', 'state', 'verified'])
    expect(job.organization.verified).toBe(true)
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
    expect(res.body.total).toBe(sampleRoles.filter((job) => job[field] === value).length)
    expect(res.body.items.every((job) => job[field] === value)).toBe(true)
  })

  it('filters by several causes at once, each repeated in the query', async () => {
    const res = await list('?category=education&category=healthcare&type=volunteer&limit=48')
    const expected = sampleRoles.filter(
      (job) => ['education', 'healthcare'].includes(job.category) && job.type === 'volunteer',
    )
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(expected.length)
    expect(res.body.items.map((job) => job.title).sort()).toEqual(expected.map((job) => job.title).sort())
  })

  it('treats an empty value as no filter', async () => {
    const res = await list('?category=&type=')
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(sampleRoles.length)
  })

  it('pages through the results', async () => {
    const res = await list('?limit=5&page=2')
    expect(res.body).toMatchObject({ page: 2, pages: Math.ceil(sampleRoles.length / 5), limit: 5 })
    expect(res.body.items).toHaveLength(5)
  })

  it('returns an empty page past the end', async () => {
    const res = await list('?page=50')
    expect(res.status).toBe(200)
    expect(res.body.items).toEqual([])
  })
})

describe('GET /api/v1/opportunities city filter', () => {
  const inCity = (city) => sampleRoles.filter((job) => job.location?.city === city)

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
    expect(res.body.total).toBe(sampleRoles.length)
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

describe('GET /api/v1/opportunities/cities', () => {
  it('lists each city with an open role once, A to Z', async () => {
    const res = await request(app).get('/api/v1/opportunities/cities')
    expect(res.status).toBe(200)
    const expected = [...new Set(sampleRoles.map((job) => job.location?.city).filter(Boolean))].sort()
    expect(res.body).toEqual({ cities: expected })
  })

  it('leaves out cities that only closed or expired roles are in', async () => {
    const res = await request(app).get('/api/v1/opportunities/cities')
    expect(res.body.cities).not.toContain('Shillong')
  })

  it("lists one state's cities with ?state=", async () => {
    const res = await request(app).get('/api/v1/opportunities/cities?state=Maharashtra')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ cities: ['Nashik', 'Pune'] })
  })

  it.each(['?state=Bombay', '?city=Pune'])('refuses %s with 400', async (query) => {
    const res = await request(app).get(`/api/v1/opportunities/cities${query}`)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
  })
})

describe('GET /api/v1/opportunities/states', () => {
  it('lists each state with an open role once, A to Z', async () => {
    const res = await request(app).get('/api/v1/opportunities/states')
    expect(res.status).toBe(200)
    const expected = [...new Set(sampleRoles.map((job) => job.location?.state).filter(Boolean))].sort()
    expect(res.body).toEqual({ states: expected })
  })

  it('leaves out states that only closed or expired roles are in', async () => {
    const res = await request(app).get('/api/v1/opportunities/states')
    expect(res.body.states).not.toContain('Meghalaya')
  })
})

describe('GET /api/v1/opportunities commitment and state filters', () => {
  it.each(['full-time', 'part-time', 'contract', 'flexible'])('finds the %s roles', async (commitment) => {
    const res = await list(`?commitment=${commitment}&limit=48`)
    expect(res.status).toBe(200)
    const expected = sampleRoles.filter((job) => job.commitment === commitment)
    expect(expected.length).toBeGreaterThan(0)
    expect(res.body.total).toBe(expected.length)
    expect(res.body.items.every((job) => job.commitment === commitment)).toBe(true)
  })

  it("finds a state's roles, leaving out remote roles with no place", async () => {
    const res = await list(`?state=${encodeURIComponent('Uttar Pradesh')}&limit=48`)
    expect(res.status).toBe(200)
    const expected = sampleRoles.filter((job) => job.location?.state === 'Uttar Pradesh')
    expect(expected.length).toBeGreaterThan(0)
    expect(res.body.items.map((job) => job.title).sort()).toEqual(expected.map((job) => job.title).sort())
  })

  it('works with the other filters', async () => {
    const res = await list('?state=Maharashtra&city=Nashik&commitment=full-time&limit=48')
    const expected = sampleRoles.filter(
      (job) => job.location?.state === 'Maharashtra' && job.location.city === 'Nashik' && job.commitment === 'full-time',
    )
    expect(res.body.items.map((job) => job.title).sort()).toEqual(expected.map((job) => job.title).sort())
  })

  it('never lists a closed role in its state', async () => {
    const res = await list('?state=Meghalaya')
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(0)
  })

  it('treats empty values as no filter', async () => {
    const res = await list('?state=&commitment=')
    expect(res.body.total).toBe(sampleRoles.length)
  })

  it.each([
    ['commitment', '?commitment=weekends', /Unknown commitment/],
    ['state', '?state=Bombay', /Unknown state/],
    ['state', '?state=maharashtra', /Unknown state/],
  ])('refuses an unknown %s with 400', async (field, query, message) => {
    const res = await list(query)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields[field]).toMatch(message)
  })
})

describe('GET /api/v1/opportunities search', () => {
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
      const text = [job.title, job.summary, ...job.skills, job.organization.name, job.location?.city ?? ''].join(' ')
      expect(text).toMatch(/\bart/i)
    }
  })

  it('finds roles by NGO name', async () => {
    const res = await list('?q=vidya')
    expect(res.body.total).toBeGreaterThan(0)
    expect(res.body.items.every((job) => job.organization.slug === 'vidya-deep')).toBe(true)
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

describe('GET /api/v1/opportunities/:slug', () => {
  it('returns the full role with its organization and up to three related roles in the same cause', async () => {
    const { slug } = await Opportunity.findOne({ title: 'Mathematics Teaching Fellow' }).lean()
    const res = await page(slug)

    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({
      slug,
      title: 'Mathematics Teaching Fellow',
      requiresCv: true,
      applyEmail: 'careers@vidyadeep.example',
    })
    expect(res.body.opportunity.responsibilities.length).toBeGreaterThan(0)
    expect(res.body.opportunity.organization).toEqual({
      name: 'Vidya Deep Collective',
      slug: 'vidya-deep',
      city: 'Pune',
      state: 'Maharashtra',
      verified: true,
      description: expect.any(String),
      foundedYear: 2012,
      causes: ['education'],
      profile: true,
    })

    expect(res.body.related.length).toBeGreaterThan(0)
    expect(res.body.related.length).toBeLessThanOrEqual(3)
    for (const job of res.body.related) {
      expect(job.category).toBe('education')
      expect(job.slug).not.toBe(slug)
      expect(job.slug).not.toBe('closed-reading-buddy-vidya-deep')
    }
  })

  it('never sends what is internal or private', async () => {
    const res = await page('mathematics-teaching-fellow-vidya-deep')
    for (const field of ['listed', 'organizationName', 'createdBy', 'updatedBy', '__v', 'createdAt', 'updatedAt']) {
      expect(res.body.opportunity).not.toHaveProperty(field)
    }
    // The organization's contact is for HireNGO staff only.
    expect(JSON.stringify(res.body)).not.toContain('+91')
    for (const field of ['email', 'phone', 'status', 'verification', 'createdBy']) {
      expect(res.body.opportunity.organization).not.toHaveProperty(field)
    }
  })

  it('still shows a closed role, so old links work', async () => {
    const res = await page('closed-reading-buddy-vidya-deep')
    expect(res.status).toBe(200)
    expect(res.body.opportunity).toMatchObject({ status: 'closed', closedReason: 'filled' })
  })

  it('shows a closed role for 90 days after it closed, then answers 404', async () => {
    const closedDaysAgo = (days, title) =>
      addRole('vidya-deep', {
        title,
        status: 'closed',
        listed: false,
        closedReason: 'deadline',
        closedAt: new Date(Date.now() - days * DAY_MS),
        deadline: new Date(Date.now() - days * DAY_MS),
      })
    const recent = await closedDaysAgo(89, 'Recently Closed Buddy')
    const old = await closedDaysAgo(91, 'Long Closed Buddy')

    const shown = await page(recent.slug)
    expect(shown.status).toBe(200)
    expect(shown.body.opportunity).toMatchObject({ status: 'closed', closedReason: 'deadline' })
    expect(shown.body.related.length).toBeGreaterThan(0)
    expect((await page(old.slug)).status).toBe(404)
  })

  it('shows a listed role past its deadline, which the page marks as closed', async () => {
    const res = await page('expired-reading-buddy-vidya-deep')
    expect(res.status).toBe(200)
    expect(new Date(res.body.opportunity.deadline).getTime()).toBeLessThan(Date.now())
  })

  it.each(['draft-reading-buddy-vidya-deep', 'reviewed-reading-buddy-vidya-deep', 'unlisted-reading-buddy-vidya-deep'])(
    'answers 404 for %s, which was never public or is not now',
    async (slug) => {
      expect((await page(slug)).status).toBe(404)
    },
  )

  it('answers 404 for a role whose organization is suspended', async () => {
    const org = await Organization.findOneAndUpdate({ slug: 'rahat' }, { status: 'suspended' }).lean()
    const role = await Opportunity.findOne({ organization: org._id, listed: true }).lean()
    expect((await page(role.slug)).status).toBe(404)
    await Organization.updateOne({ slug: 'rahat' }, { status: 'active' })
    expect((await page(role.slug)).status).toBe(200)
  })

  it.each(['no-such-role', 'Not_A_Slug'])('answers 404 NOT_FOUND for %s', async (slug) => {
    const res = await page(slug)
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'There is no role at this address.', code: 'NOT_FOUND' })
  })

  it('is no longer served at /api/v1/jobs', async () => {
    expect((await request(app).get('/api/v1/jobs')).status).toBe(404)
  })
})
