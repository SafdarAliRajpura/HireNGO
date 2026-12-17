import httpError from '../utils/httpError.js'

export default function notFound(req) {
  throw httpError(404, `Not found: ${req.originalUrl}`)
}
