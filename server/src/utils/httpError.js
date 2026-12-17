// The error code each HTTP status gets when the code that throws does not name one.
const DEFAULT_CODES = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  429: 'RATE_LIMITED',
  503: 'UNAVAILABLE',
}

export function codeForStatus(status) {
  if (DEFAULT_CODES[status]) return DEFAULT_CODES[status]
  return status >= 500 ? 'INTERNAL' : 'BAD_REQUEST'
}

/**
 * An Error that errorHandler.js sends back as { message, code, fields }.
 * code defaults from the status (404 gives NOT_FOUND); fields maps field names to messages.
 */
export default function httpError(status, message, { code, fields } = {}) {
  const error = new Error(message)
  error.isHttpError = true
  error.status = status
  error.code = code ?? codeForStatus(status)
  if (fields) error.fields = fields
  return error
}
