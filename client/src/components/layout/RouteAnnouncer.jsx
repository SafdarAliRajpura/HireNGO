import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'

// The new page sets its title in its own effect; waiting a moment also helps screen readers,
// which announce a change to a live region more reliably than text that was already there.
const ANNOUNCE_DELAY = 120

/**
 * After every change of page (not on first load, and not for #hash moves on the same page):
 * moves keyboard focus to <main>, without scrolling, and announces the new page title in a
 * visually hidden live region.
 */
export default function RouteAnnouncer() {
  const { pathname } = useLocation()
  const [message, setMessage] = useState('')
  const lastPathname = useRef(pathname)

  useEffect(() => {
    if (lastPathname.current === pathname) return undefined
    lastPathname.current = pathname

    document.getElementById('main')?.focus({ preventScroll: true })
    const timer = setTimeout(() => setMessage(document.title), ANNOUNCE_DELAY)
    return () => clearTimeout(timer)
  }, [pathname])

  return (
    <p aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </p>
  )
}
