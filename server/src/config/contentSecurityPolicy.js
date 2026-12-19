import { createHash } from 'node:crypto'

// A <script> without a src attribute, and its contents.
const INLINE_SCRIPT = /<script\b(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi

/** CSP hashes for the inline scripts of a page, such as the theme script in index.html. */
export function inlineScriptHashes(html = '') {
  return [...html.matchAll(INLINE_SCRIPT)].map(
    ([, body]) => `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`,
  )
}

function originOf(url) {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

/**
 * The Content-Security-Policy for helmet. Everything loads from this site; the only inline
 * scripts allowed are the ones in the built index.html, by hash, so the policy follows each build.
 * clientDsn is the Sentry address the browser reports errors to; storage is the file bucket's
 * origin, so a logo can load from its signed link; appUrl turns on upgrade-insecure-requests when
 * the site is served over HTTPS.
 */
export function contentSecurityPolicy({ indexHtml, clientDsn, storage, appUrl } = {}) {
  const sentry = clientDsn ? originOf(clientDsn) : null
  const directives = {
    defaultSrc: ["'self'"],
    baseUri: ["'self'"],
    scriptSrc: ["'self'", ...inlineScriptHashes(indexHtml)],
    scriptSrcAttr: ["'none'"],
    // Animations set inline style attributes, and index.html has the loading screen's first frame.
    styleSrc: ["'self'", "'unsafe-inline'"],
    // Profile photos from Google sign-in, logos from the file bucket, and the preview of a logo
    // picked on this device (a blob: link) before it is uploaded.
    imgSrc: ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com', ...(storage ? [storage] : [])],
    fontSrc: ["'self'", 'data:'],
    connectSrc: sentry ? ["'self'", sentry] : ["'self'"],
    objectSrc: ["'none'"],
    frameAncestors: ["'none'"],
    formAction: ["'self'"],
  }
  if (appUrl?.startsWith('https:')) directives.upgradeInsecureRequests = []
  return { useDefaults: false, directives }
}
