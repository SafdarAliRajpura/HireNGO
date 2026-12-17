// Talks to version 1 of the Express API. In development Vite proxies /api to it (vite.config.js).
const API_BASE = '/api/v1'

/**
 * A failed API call. status is the HTTP status, or 0 when the server could not be reached.
 * code is the API's error code (such as NOT_FOUND or VALIDATION_FAILED) and fields maps field
 * names to messages; both are null when the response did not include them.
 */
export class ApiError extends Error {
  constructor(message, status, { code = null, fields = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

/**
 * GETs /api/v1<path> and returns the parsed JSON. Throws ApiError on a network failure or a
 * non-2xx response, and rethrows the AbortError when the signal aborts.
 */
export async function getJson(path, { signal } = {}) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, { signal, headers: { Accept: 'application/json' } })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the server.', 0)
  }

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(body?.message ?? response.statusText, response.status, {
      code: body?.code ?? null,
      fields: body?.fields ?? null,
    })
  }
  return body
}
