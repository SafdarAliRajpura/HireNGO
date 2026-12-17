import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, getJson } from './api.js'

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
