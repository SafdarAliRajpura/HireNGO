// The address people open HireNGO at. It is the only origin allowed to call the API, and the
// base of every link in sign-in emails.
// - CLIENT_URL, when set, always wins (a custom domain, or a client hosted elsewhere).
// - On Render, the service's own address (RENDER_EXTERNAL_URL) is used, so the demo needs no setting.
// - Otherwise it is the Vite dev server.

export const DEV_APP_URL = 'http://localhost:5173'

export function appUrl(env = process.env) {
  const url = env.CLIENT_URL || env.RENDER_EXTERNAL_URL
  if (url) return url.replace(/\/+$/, '')
  if (env.NODE_ENV === 'production') {
    throw new Error("CLIENT_URL is not set. Set it to the site's public address, such as https://hirengo.example.")
  }
  return DEV_APP_URL
}
