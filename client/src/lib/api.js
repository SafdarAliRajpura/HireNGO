// Talks to the Express API. In development Vite proxies /api to it (vite.config.js).

/** A failed API call. status is the HTTP status, or 0 when the server could not be reached. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/**
 * GETs /api<path> and returns the parsed JSON. Throws ApiError on a network failure or a
 * non-2xx response, and rethrows the AbortError when the signal aborts.
 */
export async function getJson(path, { signal } = {}) {
  let response
  try {
    response = await fetch(`/api${path}`, { signal, headers: { Accept: 'application/json' } })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the server.', 0)
  }

  const body = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(body?.message ?? response.statusText, response.status)
  return body
}
