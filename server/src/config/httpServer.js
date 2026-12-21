// How the HTTP server treats connections behind Render's proxy.
// - The proxy reuses each connection to the API for several requests. Node's default is to close
//   one after five quiet seconds, so the proxy sometimes sends a request down a connection Node is
//   just closing, and the visitor gets a 502. Keeping connections open longer than the proxy does
//   avoids that; the header timeout must stay above it, or it closes them first.
// - On a deploy, Render moves visitors to the new instance and then asks the old one to stop
//   (SIGTERM), killing it 30 seconds later. Requests still running get a few seconds to finish
//   before the database closes, so none is cut off halfway.

export const KEEP_ALIVE_TIMEOUT_MS = 120_000
export const HEADERS_TIMEOUT_MS = KEEP_ALIVE_TIMEOUT_MS + 1_000
export const SHUTDOWN_GRACE_MS = 10_000

/** Sets the connection timeouts on a Node HTTP server and returns it. */
export function tuneHttpServer(server) {
  server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS
  server.headersTimeout = HEADERS_TIMEOUT_MS
  return server
}

/**
 * Stops taking new connections and resolves once the requests already running have finished.
 * Idle connections close at once; any request still running after graceMs is cut off.
 */
export function closeHttpServer(server, graceMs = SHUTDOWN_GRACE_MS) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => server.closeAllConnections(), graceMs)
    timer.unref()
    server.close(() => {
      clearTimeout(timer)
      resolve()
    })
  })
}
