import httpError from '../utils/httpError.js'

const MAX_DEPTH = 20

/** True when any key in the value starts with "$" or contains ".", at any depth. */
function hasOperatorKey(value, depth = 0) {
  if (value === null || typeof value !== 'object') return false
  if (depth > MAX_DEPTH) return true
  if (Array.isArray(value)) return value.some((item) => hasOperatorKey(item, depth + 1))
  return Object.entries(value).some(
    ([key, item]) => key.startsWith('$') || key.includes('.') || hasOperatorKey(item, depth + 1),
  )
}

/**
 * Refuses JSON bodies with keys such as "$gt" or "a.b", so user input can never turn into a
 * MongoDB operator or reach into a nested path. Route schemas check the rest.
 */
export default function rejectOperatorKeys(req, res, next) {
  if (hasOperatorKey(req.body)) {
    throw httpError(400, 'Field names cannot start with "$" or contain ".".')
  }
  next()
}
