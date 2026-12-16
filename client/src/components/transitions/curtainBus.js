// A tiny event bus between ThreadLink, which asks for the curtain, and ThreadCurtain,
// which plays it. Kept outside React so any link can reach the one curtain in Layout.
const listeners = new Set()

export const curtainBus = {
  /** ThreadCurtain registers here. The listener returns true when it takes the request. */
  listen(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  /**
   * Asks the curtain to cover the page and call onCovered once it has.
   * Returns false when no curtain can play (none mounted, or reduced motion),
   * so the caller should navigate straight away.
   */
  cover(onCovered) {
    for (const listener of listeners) {
      if (listener(onCovered)) return true
    }
    return false
  },
}
