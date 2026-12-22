// The origin check on our own routes (decision 0001): changes must come from the site itself.
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { DEV_APP_URL } from '../src/config/appUrl.js'

const app = createApp()

// No route takes a POST at /api/v1/opportunities yet, so a request that passes the check ends in 404.
const PATH = '/api/v1/opportunities'

describe('origin check on POST, PUT, PATCH and DELETE', () => {
  it.each(['post', 'put', 'patch', 'delete'])('lets %s from the site through', async (method) => {
    const res = await request(app)[method](PATH).set('Origin', DEV_APP_URL).send({})
    expect(res.status).toBe(404)
  })

  it.each([
    ['another site', { Origin: 'https://evil.example' }],
    ['the same host on another port', { Origin: 'http://localhost:5174' }],
    ['the same host over another scheme', { Origin: 'https://localhost:5173' }],
    ['an opaque origin', { Origin: 'null' }],
    ['a page on another site, by Referer', { Referer: 'https://evil.example/form' }],
    ['no Origin or Referer', {}],
  ])('refuses %s with 403 ORIGIN_NOT_ALLOWED', async (_, headers) => {
    const res = await request(app).post(PATH).set(headers).send({})
    expect(res.status).toBe(403)
    expect(res.body).toEqual({
      message: 'This request did not come from the HireNGO site.',
      code: 'ORIGIN_NOT_ALLOWED',
    })
  })

  it('accepts a Referer from the site when Origin is missing', async () => {
    const res = await request(app).put(PATH).set('Referer', `${DEV_APP_URL}/onboarding/talent`).send({})
    expect(res.status).toBe(404)
  })

  it('goes by Origin when both are sent', async () => {
    const res = await request(app)
      .post(PATH)
      .set({ Origin: 'https://evil.example', Referer: `${DEV_APP_URL}/` })
      .send({})
    expect(res.status).toBe(403)
  })

  it('leaves reads open to any page', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example')
    expect(res.status).toBe(200)
  })

  it('refuses before reading the body', async () => {
    const res = await request(app)
      .post(PATH)
      .set({ Origin: 'https://evil.example', 'Content-Type': 'application/json' })
      .send('{"broken":')
    expect(res.status).toBe(403)
  })

  it('checks the address the site is served from', async () => {
    const previous = process.env.CLIENT_URL
    process.env.CLIENT_URL = 'https://hirengo.example/'
    try {
      const hosted = createApp()
      expect((await request(hosted).post(PATH).set('Origin', 'https://hirengo.example').send({})).status).toBe(404)
      expect((await request(hosted).post(PATH).set('Origin', DEV_APP_URL).send({})).status).toBe(403)
    } finally {
      if (previous === undefined) delete process.env.CLIENT_URL
      else process.env.CLIENT_URL = previous
    }
  })
})
