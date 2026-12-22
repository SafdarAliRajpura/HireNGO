// App-wide behaviour that needs no database: health, error format, headers, limits and the
// query checks that run before any database work.
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { DEV_APP_URL } from '../src/config/appUrl.js'

const app = createApp()
// Changes must come from the site itself (sameOrigin.js), so these posts carry its Origin.
const post = (path) => request(app).post(path).set('Origin', DEV_APP_URL)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

describe('GET /api/health', () => {
  it('reports the server and database state', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ status: 'ok', db: 'disconnected' })
  })
})

describe('error format', () => {
  it('answers unknown routes with 404 NOT_FOUND', async () => {
    const res = await request(app).get('/api/v1/nowhere')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ message: 'Not found: /api/v1/nowhere', code: 'NOT_FOUND' })
  })

  it('keeps the old unversioned jobs path closed', async () => {
    const res = await request(app).get('/api/jobs')
    expect(res.status).toBe(404)
  })

  it('answers malformed JSON with 400 BAD_REQUEST', async () => {
    const res = await post('/api/v1/opportunities')
      .set('Content-Type', 'application/json')
      .send('{"title":')
    expect(res.status).toBe(400)
    expect(res.body).toEqual({ message: 'The request body is not valid JSON.', code: 'BAD_REQUEST' })
  })

  it('answers an oversized body with 413', async () => {
    const res = await post('/api/v1/opportunities')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ text: 'x'.repeat(1_100_000) }))
    expect(res.status).toBe(413)
    expect(res.body.code).toBe('PAYLOAD_TOO_LARGE')
  })

  it.each([{ $where: 'sleep(1000)' }, { title: { $gt: '' } }, { list: [{ 'a.b': 1 }] }])(
    'refuses operator keys in the body: %j',
    async (body) => {
      const res = await post('/api/v1/opportunities').send(body)
      expect(res.status).toBe(400)
      expect(res.body.code).toBe('BAD_REQUEST')
    },
  )

  it('lets ordinary bodies through to routing', async () => {
    const res = await post('/api/v1/opportunities').send({ title: 'Teacher', tags: ['a', 'b'] })
    expect(res.status).toBe(404)
  })
})

describe('request ids', () => {
  it('gives every response a new id', async () => {
    const res = await request(app).get('/api/health')
    expect(res.headers['x-request-id']).toMatch(UUID)
  })

  it('keeps a safe id from the proxy', async () => {
    const res = await request(app).get('/api/health').set('X-Request-Id', 'edge-1234abcd')
    expect(res.headers['x-request-id']).toBe('edge-1234abcd')
  })

  it('replaces an unsafe id', async () => {
    const res = await request(app).get('/api/health').set('X-Request-Id', 'bad id <script>')
    expect(res.headers['x-request-id']).toMatch(UUID)
  })
})

describe('security headers and CORS', () => {
  it('sends helmet headers and hides Express', async () => {
    const res = await request(app).get('/api/health')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-powered-by']).toBeUndefined()
  })

  it('allows the client origin only', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:5173')
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173')
  })
})

describe('rate limit', () => {
  it('answers 429 RATE_LIMITED with Retry-After once the limit is used up', async () => {
    const limited = createApp({ rateLimit: { limit: 2 } })
    await request(limited).get('/api/v1/nowhere')
    await request(limited).get('/api/v1/nowhere')
    const res = await request(limited).get('/api/v1/nowhere')

    expect(res.status).toBe(429)
    expect(res.body.code).toBe('RATE_LIMITED')
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0)

    const health = await request(limited).get('/api/health')
    expect(health.status).toBe(200)
  })
})

describe('GET /api/v1/opportunities query checks', () => {
  it('refuses an unknown cause, naming the allowed ones', async () => {
    const res = await request(app).get('/api/v1/opportunities?category=space')
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields.category).toMatch(/^Unknown category\. Use one of: education, healthcare/)
    expect(res.body.message).toBe(res.body.fields.category)
  })

  it.each([
    ['page=0', 'page'],
    ['page=1001', 'page'],
    ['page=two', 'page'],
    ['page=99999999999', 'page'],
    ['limit=49', 'limit'],
    ['type=intern', 'type'],
    ['mode=moon', 'mode'],
    ['sort=random', 'sort'],
    ['q=a&q=b', 'q'],
    ['category=education&category=space', 'category'],
    ['utm_source=mail', 'utm_source'],
  ])('refuses %s', async (query, field) => {
    const res = await request(app).get(`/api/v1/opportunities?${query}`)
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fields)).toEqual([field])
  })

  it('lists every problem at once', async () => {
    const res = await request(app).get('/api/v1/opportunities?category=space&page=0')
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Some details need fixing.')
    expect(Object.keys(res.body.fields).sort()).toEqual(['category', 'page'])
  })
})
