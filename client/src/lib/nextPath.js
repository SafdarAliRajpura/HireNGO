// "?next=" return links (docs/MVP_SPEC.md, 6.1): only paths on this site are followed.

export const LOGIN_PATH = '/login'

// Any origin works here: a path that resolves to a different origin is leaving the site.
const PROBE_ORIGIN = 'https://hirengo.invalid'
const MAX_LENGTH = 2000

/**
 * Returns `value` as a path on this site (pathname, query and hash), or null when it is
 * missing, too long, or could lead anywhere else: "https://…", "//host", "/\host" or a path
 * with control characters. A return link to the login page itself is dropped as well.
 */
export function safeNextPath(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_LENGTH) return null
  if (!value.startsWith('/') || value.startsWith('//')) return null
  // Backslashes and control characters can turn "/x" into "//host" in some browsers.
  // eslint-disable-next-line no-control-regex
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return null

  let url
  try {
    url = new URL(value, PROBE_ORIGIN)
  } catch {
    return null
  }
  if (url.origin !== PROBE_ORIGIN || url.pathname === LOGIN_PATH) return null
  return `${url.pathname}${url.search}${url.hash}`
}

/** The login page, with a return link to `location` ({ pathname, search, hash }). */
export function loginPath({ pathname, search = '', hash = '' }) {
  return `${LOGIN_PATH}?next=${encodeURIComponent(`${pathname}${search}${hash}`)}`
}
