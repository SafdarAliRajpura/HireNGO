// Whether the loading screen is up. The inline script in index.html decides before the app
// starts and sets data-loader on <html>: "full" on the first visit of a browser session,
// "quick" on later loads, and nothing for reduced motion or a back/forward visit. Reading
// that one answer here means every component agrees from its very first render.

// Keep in sync with the inline script in client/index.html.
export const LOADER_SESSION_KEY = 'hirengo:loom-loader'

const root = typeof document === 'undefined' ? null : document.documentElement
const initial = root?.dataset.loader
let variant = initial === 'full' || initial === 'quick' ? initial : null
const listeners = new Set()

export const loaderGate = {
  /** 'full', 'quick', or null once the loader has finished (or was never shown). */
  getVariant: () => variant,

  isActive: () => variant !== null,

  /** Called by the loader as it starts to leave, so pages can begin their entrances. */
  finish() {
    if (variant === null) return
    variant = null
    root?.removeAttribute('data-loader')
    listeners.forEach((listener) => listener())
  },

  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
