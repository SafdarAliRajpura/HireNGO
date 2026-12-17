import * as Sentry from '@sentry/react'

// Query keys that can carry a secret, an email address or a return path. Sentry also hides
// tokens and keys itself.
const PRIVATE_QUERY_KEYS = ['token', 'code', 'email', 'callbackURL', 'next']

/**
 * Starts error tracking in the browser. main.jsx loads this file only in builds made with
 * VITE_SENTRY_DSN, so development and local builds never load or send anything.
 */
export function startMonitoring(dsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    // The commit being built, so an error can be matched to a deploy (see vite.config.js).
    release: import.meta.env.VITE_RELEASE || undefined,
    // Only errors from HireNGO's own scripts, not from browser extensions.
    allowUrls: [window.location.origin],
    // Send the error and where it happened, never who it happened to.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: { deny: PRIVATE_QUERY_KEYS },
    },
  })
}
