import { Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { appShell } from '../../data/appAreas.js'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import PageLoader from '../layout/PageLoader.jsx'
import RouteAnnouncer from '../layout/RouteAnnouncer.jsx'
import ScrollToTop from '../layout/ScrollToTop.jsx'
import AppRail from './AppRail.jsx'
import AppTabBar from './AppTabBar.jsx'
import AppTopBar from './AppTopBar.jsx'

const RAIL_STORAGE_KEY = 'hirengo-rail'

function readRailCollapsed() {
  try {
    return window.localStorage.getItem(RAIL_STORAGE_KEY) === 'collapsed'
  } catch {
    return false
  }
}

function storeRailCollapsed(collapsed) {
  try {
    window.localStorage.setItem(RAIL_STORAGE_KEY, collapsed ? 'collapsed' : 'open')
  } catch {
    // Storage can be blocked; the rail still toggles for this visit.
  }
}

// Moves keyboard focus into the page (not just the scroll position) and keeps "#main" out of the URL.
function skipToMain(event) {
  event.preventDefault()
  document.getElementById('main')?.focus()
}

/**
 * The workroom around every signed-in page: a top bar, a side rail from 768px (icons only below
 * 1024px, and collapsible above), and a tab bar along the bottom of phones. Pages render as
 * children inside <main>.
 */
export default function AppLayout({ area, children }) {
  const wide = useMediaQuery('(min-width: 1024px)')
  const [railCollapsed, setRailCollapsed] = useState(readRailCollapsed)
  const collapsed = !wide || railCollapsed
  const { key } = useLocation()

  // Arriving from another part of the site (the login page, say), focus moves into the page,
  // as RouteAnnouncer does for moves inside the area. A first page load ('default') starts at the top.
  useEffect(() => {
    if (key !== 'default') document.getElementById('main')?.focus({ preventScroll: true })
    // Only when the workroom first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleRail = () => {
    storeRailCollapsed(!railCollapsed)
    setRailCollapsed(!railCollapsed)
  }

  return (
    <div className="min-h-screen bg-bg">
      <a
        href="#main"
        onClick={skipToMain}
        className="fixed top-3 left-4 z-[110] -translate-y-[calc(100%+2rem)] rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-indigo transition-transform duration-200 ease-thread focus:translate-y-0 focus:shadow-lift focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none motion-reduce:transition-none"
      >
        {appShell.skipLink}
      </a>
      <AppTopBar area={area} />
      <div className="flex">
        <AppRail area={area} collapsed={collapsed} canCollapse={wide} onToggle={toggleRail} />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 pb-24 focus:outline-none md:pb-0">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-10 lg:px-10">
            <Suspense fallback={<PageLoader />}>{children}</Suspense>
          </div>
        </main>
      </div>
      <AppTabBar area={area} />
      <ScrollToTop />
      <RouteAnnouncer />
    </div>
  )
}
