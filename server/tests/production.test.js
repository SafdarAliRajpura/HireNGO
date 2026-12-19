// Production pieces that need no database: serving the React build next to the API, the
// content security policy, the site address, and error tracking staying off without a DSN.
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { appUrl } from '../src/config/appUrl.js'
import { contentSecurityPolicy, inlineScriptHashes } from '../src/config/contentSecurityPolicy.js'
import { initMonitoring } from '../src/config/monitoring.js'
import { readClientBuild } from '../src/middleware/serveClient.js'

const THEME_SCRIPT = "\n      document.documentElement.setAttribute('data-theme', 'light')\n    "
const INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <script>${THEME_SCRIPT}</script>
    <script type="module" crossorigin src="/assets/index-abc123.js"></script>
  </head>
  <body><div id="root"></div></body>
</html>`

const sha256 = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`

let dir
let emptyDir
let app

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'hirengo-client-'))
  emptyDir = mkdtempSync(join(tmpdir(), 'hirengo-empty-'))
  mkdirSync(join(dir, 'assets'))
  writeFileSync(join(dir, 'index.html'), INDEX_HTML)
  writeFileSync(join(dir, 'assets', 'index-abc123.js'), 'console.log("app")')
  writeFileSync(join(dir, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>')
  app = createApp({ client: readClientBuild(dir) })
})

afterAll(() => {
  rmSync(dir, { recursive: true, force: true })
  rmSync(emptyDir, { recursive: true, force: true })
})

describe('serving the client build', () => {
  it('answers the home page with index.html, checked again on every visit', async () => {
    const res = await request(app).get('/').set('Accept', 'text/html')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/text\/html/)
    expect(res.headers['cache-control']).toBe('no-cache')
    expect(res.text).toContain('<div id="root"></div>')
  })

  it('answers app routes with index.html so React Router can take over', async () => {
    for (const path of ['/jobs/field-coordinator-pune', '/app/applications', '/login?next=%2Fapp']) {
      const res = await request(app).get(path).set('Accept', 'text/html')
      expect(res.status, path).toBe(200)
      expect(res.text, path).toContain('<div id="root"></div>')
    }
  })

  it('answers HEAD requests for pages', async () => {
    const res = await request(app).head('/about').set('Accept', 'text/html')
    expect(res.status).toBe(200)
  })

  it('serves hashed assets with a year-long cache', async () => {
    const res = await request(app).get('/assets/index-abc123.js')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/javascript/)
    expect(res.headers['cache-control']).toBe('public, max-age=31536000, immutable')
  })

  it('serves other public files without the long cache', async () => {
    const res = await request(app).get('/favicon.svg')
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).not.toMatch(/immutable/)
  })

  it('answers a missing asset with the JSON 404, not the page', async () => {
    const res = await request(app).get('/assets/index-oldhash.js').set('Accept', 'text/html')
    expect(res.status).toBe(404)
    expect(res.body.code).toBe('NOT_FOUND')
  })

  it('keeps API paths on the API', async () => {
    const missing = await request(app).get('/api/v1/nowhere').set('Accept', 'text/html')
    expect(missing.status).toBe(404)
    expect(missing.body.code).toBe('NOT_FOUND')

    const health = await request(app).get('/api/health')
    expect(health.status).toBe(200)
    expect(health.body.status).toBe('ok')
  })

  it('does not answer other requests with the page', async () => {
    const json = await request(app).get('/jobs').set('Accept', 'application/json')
    expect(json.status).toBe(404)

    const post = await request(app).post('/jobs').set('Accept', 'text/html')
    expect(post.status).toBe(404)
  })

  it("allows the build's inline scripts by hash and nothing else inline", async () => {
    const res = await request(app).get('/').set('Accept', 'text/html')
    const csp = res.headers['content-security-policy']
    expect(csp).toContain(`script-src 'self' ${sha256(THEME_SCRIPT)}`)
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/)
  })
})

describe('without a client build', () => {
  it('finds no build in a folder without index.html', () => {
    expect(readClientBuild(emptyDir)).toBeNull()
  })

  it('serves the API only', async () => {
    const res = await request(createApp()).get('/').set('Accept', 'text/html')
    expect(res.status).toBe(404)
    expect(res.body.code).toBe('NOT_FOUND')
  })
})

describe('content security policy', () => {
  it('hashes inline scripts and skips scripts with a src', () => {
    const html = '<script>a()</script><script type="module" src="/x.js"></script><script nonce="n">\n b()\n</script>'
    expect(inlineScriptHashes(html)).toEqual([sha256('a()'), sha256('\n b()\n')])
  })

  it('lets the browser report to the Sentry ingest address, without the key', () => {
    const { directives } = contentSecurityPolicy({ clientDsn: 'https://publickey@o123.ingest.us.sentry.io/456' })
    expect(directives.connectSrc).toEqual(["'self'", 'https://o123.ingest.us.sentry.io'])
  })

  it('ignores a malformed DSN', () => {
    const { directives } = contentSecurityPolicy({ clientDsn: 'not a url' })
    expect(directives.connectSrc).toEqual(["'self'"])
  })

  it('lets logos load from the file bucket when there is one', () => {
    const bucket = 'https://s3.eu-central-003.backblazeb2.com'
    expect(contentSecurityPolicy({ storage: bucket }).directives.imgSrc).toContain(bucket)
    expect(contentSecurityPolicy({}).directives.imgSrc).toEqual(["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com'])
  })

  it('upgrades insecure requests only on an HTTPS site', () => {
    expect(contentSecurityPolicy({ appUrl: 'https://hirengo.onrender.com' }).directives).toHaveProperty(
      'upgradeInsecureRequests',
    )
    expect(contentSecurityPolicy({ appUrl: 'http://localhost:5000' }).directives).not.toHaveProperty(
      'upgradeInsecureRequests',
    )
  })
})

describe('site address', () => {
  it('prefers CLIENT_URL, without a trailing slash', () => {
    const env = { CLIENT_URL: 'https://hirengo.example/', RENDER_EXTERNAL_URL: 'https://hirengo.onrender.com' }
    expect(appUrl(env)).toBe('https://hirengo.example')
  })

  it('uses the Render address when CLIENT_URL is not set', () => {
    const env = { NODE_ENV: 'production', RENDER_EXTERNAL_URL: 'https://hirengo.onrender.com' }
    expect(appUrl(env)).toBe('https://hirengo.onrender.com')
  })

  it('falls back to the Vite dev server outside production', () => {
    expect(appUrl({ NODE_ENV: 'development' })).toBe('http://localhost:5173')
  })

  it('refuses to guess in production', () => {
    expect(() => appUrl({ NODE_ENV: 'production' })).toThrow(/CLIENT_URL is not set/)
  })
})

describe('error tracking', () => {
  it('stays off without SENTRY_DSN', () => {
    expect(initMonitoring({ NODE_ENV: 'production' })).toBe(false)
  })
})
