// Connection timeouts behind Render's proxy, and letting running requests finish on shutdown.
import { createServer, request } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import {
  HEADERS_TIMEOUT_MS,
  KEEP_ALIVE_TIMEOUT_MS,
  closeHttpServer,
  tuneHttpServer,
} from '../src/config/httpServer.js'

let server

afterEach(() => {
  server?.closeAllConnections()
  server?.close()
  server = undefined
})

/** Starts a server whose requests answer after delayMs, on a free port. */
function startServer(delayMs) {
  server = createServer((req, res) => {
    setTimeout(() => res.end('done'), delayMs)
  })
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)))
}

/** Sends a GET and resolves with its body, or with 'cut off' when the connection drops. */
function get(port) {
  return new Promise((resolve) => {
    const req = request({ host: '127.0.0.1', port, path: '/' }, (res) => {
      let body = ''
      res.on('data', (chunk) => (body += chunk))
      res.on('end', () => resolve(body))
      res.on('error', () => resolve('cut off'))
    })
    req.on('error', () => resolve('cut off'))
    req.end()
  })
}

/** Resolves once the server has a connection open. */
async function connected() {
  for (let tries = 0; tries < 50; tries += 1) {
    const count = await new Promise((resolve) => server.getConnections((_, n) => resolve(n)))
    if (count > 0) return
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  throw new Error('The request never reached the server.')
}

describe('tuneHttpServer', () => {
  it('keeps connections open longer than the proxy, with the header timeout above that', () => {
    server = tuneHttpServer(createServer())

    expect(server.keepAliveTimeout).toBe(KEEP_ALIVE_TIMEOUT_MS)
    expect(server.headersTimeout).toBe(HEADERS_TIMEOUT_MS)
    expect(KEEP_ALIVE_TIMEOUT_MS).toBeGreaterThan(5_000)
    expect(HEADERS_TIMEOUT_MS).toBeGreaterThan(KEEP_ALIVE_TIMEOUT_MS)
    expect(HEADERS_TIMEOUT_MS).toBeLessThanOrEqual(server.requestTimeout)
  })
})

describe('closeHttpServer', () => {
  it('lets a running request finish before it resolves', async () => {
    const port = await startServer(200)
    const answer = get(port)
    await connected()

    const started = Date.now()
    await closeHttpServer(server, 2_000)

    expect(Date.now() - started).toBeGreaterThanOrEqual(150)
    expect(await answer).toBe('done')
    expect(server.listening).toBe(false)
  })

  it('cuts off a request that runs past the grace period', async () => {
    const port = await startServer(5_000)
    const answer = get(port)
    await connected()

    const started = Date.now()
    await closeHttpServer(server, 100)

    expect(Date.now() - started).toBeLessThan(2_000)
    expect(await answer).toBe('cut off')
  })

  it('resolves at once when nothing is running', async () => {
    await startServer(0)

    await closeHttpServer(server, 2_000)

    expect(server.listening).toBe(false)
  })
})
