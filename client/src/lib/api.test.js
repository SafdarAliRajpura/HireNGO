import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, getJson, sendFile, sendJson } from './api.js'

function respond(status, body) {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return new Response(text, { status, headers: { 'Content-Type': 'application/json' } })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getJson', () => {
  it('calls version 1 of the API and returns the JSON', async () => {
    const fetch = vi.fn().mockResolvedValue(respond(200, { items: [] }))
    vi.stubGlobal('fetch', fetch)

    await expect(getJson('/jobs?page=2')).resolves.toEqual({ items: [] })
    expect(fetch).toHaveBeenCalledWith('/api/v1/jobs?page=2', expect.objectContaining({ headers: { Accept: 'application/json' } }))
  })

  it('throws an ApiError with the status, code and field messages', async () => {
    const body = { message: 'Unknown category.', code: 'VALIDATION_FAILED', fields: { category: 'Unknown category.' } }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respond(400, body)))

    const error = await getJson('/jobs?category=space').catch((err) => err)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ message: 'Unknown category.', status: 400, code: 'VALIDATION_FAILED', fields: body.fields })
  })

  it('copes with an error response that is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Bad gateway', { status: 502, statusText: 'Bad Gateway' })))

    const error = await getJson('/jobs').catch((err) => err)
    expect(error).toMatchObject({ message: 'Bad Gateway', status: 502, code: null, fields: null })
  })

  it('reports status 0 when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await getJson('/jobs').catch((err) => err)
    expect(error).toMatchObject({ name: 'ApiError', status: 0, message: 'Could not reach the server.' })
  })

  it('rethrows an abort so callers can ignore it', async () => {
    const abort = new DOMException('The operation was aborted.', 'AbortError')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abort))

    await expect(getJson('/jobs')).rejects.toBe(abort)
  })
})

describe('sendJson', () => {
  it('POSTs the body as JSON and returns the reply', async () => {
    const fetch = vi.fn().mockResolvedValue(respond(200, { ok: true }))
    vi.stubGlobal('fetch', fetch)

    await expect(sendJson('/auth/sign-in/email', { email: 'a@b.example' })).resolves.toEqual({ ok: true })
    expect(fetch).toHaveBeenCalledWith(
      '/api/v1/auth/sign-in/email',
      expect.objectContaining({
        method: 'POST',
        body: '{"email":"a@b.example"}',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      }),
    )
  })

  it('takes another method and sends an empty object by default', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetch)

    await expect(sendJson('/me', undefined, { method: 'DELETE' })).resolves.toBeNull()
    expect(fetch).toHaveBeenCalledWith('/api/v1/me', expect.objectContaining({ method: 'DELETE', body: '{}' }))
  })

  it('throws an ApiError with the code from the reply', async () => {
    const body = { message: 'Invalid email or password', code: 'INVALID_EMAIL_OR_PASSWORD' }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respond(401, body)))

    const error = await sendJson('/auth/sign-in/email', {}).catch((err) => err)
    expect(error).toMatchObject({ status: 401, code: 'INVALID_EMAIL_OR_PASSWORD' })
  })
})

describe('sendFile', () => {
  it('sends the file as the raw body, with its type and encoded name', async () => {
    const fetch = vi.fn().mockResolvedValue(respond(201, { organization: {} }))
    vi.stubGlobal('fetch', fetch)
    const file = new File(['%PDF-1.7'], 'प्रमाण पत्र.pdf', { type: 'application/pdf' })

    await expect(sendFile('/orgs/1/verification/documents?kind=registration', file)).resolves.toEqual({ organization: {} })
    expect(fetch).toHaveBeenCalledWith(
      '/api/v1/orgs/1/verification/documents?kind=registration',
      expect.objectContaining({
        method: 'POST',
        body: file,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/pdf',
          'X-File-Name': encodeURIComponent('प्रमाण पत्र.pdf'),
        },
      }),
    )
  })

  it('takes another method and a file without a type', async () => {
    const fetch = vi.fn().mockResolvedValue(respond(200, {}))
    vi.stubGlobal('fetch', fetch)
    await sendFile('/orgs/1/logo', new File(['x'], 'logo'), { method: 'PUT' })
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' } })
  })
})
