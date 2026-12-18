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
 * Calls /api/v1<path> and returns the parsed JSON (null for an empty body). Throws ApiError on
 * a network failure or a non-2xx response, and rethrows the AbortError when the signal aborts.
 * Requests go to the same origin, so the browser sends the session cookie with them.
 */
async function request(path, { method = 'GET', body, file, signal } = {}) {
  const headers = { Accept: 'application/json' }
  if (file) {
    // A file goes as the raw body, with its name in a header (the API's upload format).
    headers['Content-Type'] = file.type || 'application/octet-stream'
    headers['X-File-Name'] = encodeURIComponent(file.name ?? '')
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      signal,
      headers,
      body: file ?? (body === undefined ? undefined : JSON.stringify(body)),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the server.', 0)
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(data?.message ?? response.statusText, response.status, {
      code: data?.code ?? null,
      fields: data?.fields ?? null,
    })
  }
  return data
}

/** GETs /api/v1<path> and returns the parsed JSON. */
export function getJson(path, { signal } = {}) {
  return request(path, { signal })
}

/** Sends `body` as JSON to /api/v1<path> (POST unless `method` says otherwise). */
export function sendJson(path, body = {}, { method = 'POST', signal } = {}) {
  return request(path, { method, body, signal })
}

/** Uploads a File (or Blob with a name) to /api/v1<path> as the raw body (POST unless `method` says otherwise). */
export function sendFile(path, file, { method = 'POST', signal } = {}) {
  return request(path, { method, file, signal })
}
