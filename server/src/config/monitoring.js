import * as Sentry from '@sentry/node'

// Error tracking with Sentry. It is on only when SENTRY_DSN is set, as on the hosted demo, so
// development, tests and the seed script never send anything.

// Query keys that can carry a secret or an email address. Sentry also hides tokens and keys itself.
const PRIVATE_QUERY_KEYS = ['token', 'code', 'email', 'callbackURL']
// The only request headers sent with an error.
const SAFE_HEADERS = ['user-agent', 'accept', 'content-type', 'x-request-id']

/** Starts Sentry when SENTRY_DSN is set. Returns whether it is on. */
export function initMonitoring(env = process.env) {
  if (!env.SENTRY_DSN) return false
  if (Sentry.isInitialized()) return true

  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT || env.NODE_ENV || 'development',
    // The commit being run, so an error can be matched to a deploy.
    release: env.SENTRY_RELEASE || env.RENDER_GIT_COMMIT || undefined,
    // Errors only: no tracing, no profiling and no load-time patching of Express or other modules.
    enableRuntimeChannelInjection: false,
    // The error handler reports server errors itself (reportError below), once it has told
    // client mistakes such as bad input apart from real failures.
    integrations: [Sentry.expressIntegration({ shouldHandleError: false })],
    // Send the error and where it happened, never who it happened to.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: { allow: SAFE_HEADERS }, response: false },
      httpBodies: [],
      urlQueryParams: { deny: PRIVATE_QUERY_KEYS },
      databaseQueryData: false,
      stackFrameVariables: false,
    },
  })
  return true
}

/** Reports a server error, tagged with the request id that the response and the log line carry. */
export function reportError(error, req) {
  if (!Sentry.isInitialized()) return
  Sentry.withScope((scope) => {
    if (req) {
      scope.setTag('request_id', String(req.id ?? ''))
      scope.setTag('method', req.method)
      scope.setTag('path', req.path)
    }
    Sentry.captureException(error)
  })
}

/** Sends any reports still queued, before the process exits. */
export async function closeMonitoring(timeout = 2000) {
  if (Sentry.isInitialized()) await Sentry.close(timeout)
}
