import httpError from '../utils/httpError.js'

// Methods that change something. GET and HEAD stay open to any page and tool.
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function originOf(value) {
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

/**
 * Refuses a POST, PUT, PATCH or DELETE that does not come from the site itself, with 403
 * ORIGIN_NOT_ALLOWED. It reads the Origin header, or Referer when a browser leaves Origin out.
 * With the SameSite=Lax cookie this stands in for CSRF tokens (decision 0001). The sign-in
 * service runs the same check on its own routes.
 */
export default function sameOrigin(siteUrl) {
  const allowed = originOf(siteUrl)

  return function checkOrigin(req, res, next) {
    if (!UNSAFE_METHODS.has(req.method)) return next()

    const source = req.get('Origin') ?? req.get('Referer')
    if (!source || originOf(source) !== allowed) {
      throw httpError(403, 'This request did not come from the HireNGO site.', { code: 'ORIGIN_NOT_ALLOWED' })
    }
    next()
  }
}
