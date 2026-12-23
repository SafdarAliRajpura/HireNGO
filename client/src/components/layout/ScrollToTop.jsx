import { useLenis } from 'lenis/react'
import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// How long to keep looking for a hash target that a lazy page has not rendered yet.
const HASH_WAIT_MS = 3000

// lenis.reset() stops any scroll in flight and syncs Lenis to the real scroll position,
// as Lenis recommends before a router scrolls the page. Without it, a stale position
// can make Lenis think it is already at the target and skip the scroll.
function scrollToTop(lenis, immediate) {
  if (lenis) {
    lenis.reset()
    lenis.scrollTo(0, { immediate, force: true })
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }
}

// The 80px navbar offset comes from scroll-padding-top on <html> (index.css),
// which Lenis, scrollIntoView, in-page anchors and keyboard focus all honour.
function scrollToElement(lenis, element, immediate) {
  if (lenis) {
    lenis.resize() // the new page may be taller than Lenis last measured
    lenis.reset()
    lenis.scrollTo(element, { immediate, force: true })
  } else {
    element.scrollIntoView({ block: 'start' })
  }
}

function idFromHash(hash) {
  try {
    return decodeURIComponent(hash.slice(1))
  } catch {
    return hash.slice(1)
  }
}

// Scrolls to the element a URL hash names, waiting for it to render if needed. Returns a cancel function.
function scrollToHash(getLenis, hash, immediate) {
  const id = idFromHash(hash)
  const deadline = performance.now() + HASH_WAIT_MS
  let frame = 0

  const attempt = () => {
    const element = document.getElementById(id)
    if (element) scrollToElement(getLenis(), element, immediate)
    else if (performance.now() < deadline) frame = requestAnimationFrame(attempt)
  }

  attempt()
  return () => cancelAnimationFrame(frame)
}

/**
 * A new page starts at the top. A URL hash such as /#search scrolls to that element instead,
 * clear of the navbar. Uses Lenis when it is running, otherwise native scrolling.
 * A navigation within the same page can pass state { keepScroll: true } (the jobs filters do)
 * to stay where the reader is. A replace that only gives the page on screen a new address (a new
 * draft getting its edit address) passes { sameView: true } and stays put too.
 */
export default function ScrollToTop() {
  const { pathname, hash, key, state } = useLocation()
  const keepScroll = Boolean(state?.keepScroll)
  const sameView = useNavigationType() === 'REPLACE' && Boolean(state?.sameView)
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  const lastPathname = useRef(pathname)
  const hasMounted = useRef(false)

  useLayoutEffect(() => {
    lenisRef.current = lenis
  }, [lenis])

  // A layout effect, so the jump happens before the new page is painted.
  useLayoutEffect(() => {
    const isFirstRun = !hasMounted.current
    const pathChanged = lastPathname.current !== pathname
    lastPathname.current = pathname
    const getLenis = () => lenisRef.current

    if (pathChanged && !sameView) scrollToTop(getLenis(), true)
    // Jump straight to the target on first load; glide to it after a click.
    if (hash) return scrollToHash(getLenis, hash, isFirstRun)
    // Same page without a hash (say, the logo link while already on Home): glide back up.
    if (!isFirstRun && !pathChanged && !keepScroll) scrollToTop(getLenis(), false)
    return undefined
  }, [pathname, hash, key, keepScroll, sameView])

  // Declared after the effect above, so that effect still sees false on mount,
  // including StrictMode's second mount in development.
  useLayoutEffect(() => {
    hasMounted.current = true
    return () => {
      hasMounted.current = false
    }
  }, [])

  return null
}
