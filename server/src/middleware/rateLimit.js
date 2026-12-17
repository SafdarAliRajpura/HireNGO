import { rateLimit } from 'express-rate-limit'
import httpError from '../utils/httpError.js'

/**
 * Limits how many requests one IP address can make: 300 a minute by default. Over the limit,
 * the client gets 429 RATE_LIMITED with a Retry-After header. Behind a proxy, set TRUST_PROXY
 * so the limit counts the visitor's address, not the proxy's.
 */
export default function apiRateLimit({ limit = 300, windowMs = 60_000 } = {}) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(req, res, next) {
      next(httpError(429, 'Too many requests. Please wait a moment and try again.'))
    },
  })
}
