import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'
import { site } from '../../data/site.js'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import ThreadCurtain from '../transitions/ThreadCurtain.jsx'
import Footer from './Footer.jsx'
import LoomLoader from './LoomLoader.jsx'
import Navbar from './Navbar.jsx'
import NeedleCursor from './NeedleCursor.jsx'
import PageLoader from './PageLoader.jsx'
import RouteAnnouncer from './RouteAnnouncer.jsx'
import ScrollToTop from './ScrollToTop.jsx'
import SmoothScroll from './SmoothScroll.jsx'

// Moves keyboard focus into the page (not just the scroll position) and keeps "#main" out of the URL.
function skipToMain(event) {
  event.preventDefault()
  document.getElementById('main')?.focus()
}

/** The shell every route renders inside. Pages swap in at the Outlet. */
export default function Layout() {
  // The navbar is fixed. The home hero sits underneath it; other pages start below it.
  const isHome = useLocation().pathname === '/'
  // The needle cursor is for a mouse or trackpad, and only when motion is welcome.
  const finePointer = useMediaQuery('(pointer: fine)')
  const reducedMotion = usePrefersReducedMotion()

  return (
    <SmoothScroll>
      <div className="flex min-h-screen flex-col">
        <a
          href="#main"
          onClick={skipToMain}
          className="fixed top-4 left-4 z-[110] -translate-y-[calc(100%+2rem)] rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-indigo transition-transform duration-200 ease-thread focus:translate-y-0 focus:shadow-lift focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none motion-reduce:transition-none"
        >
          {site.skipLink}
        </a>
        <Navbar />
        <main id="main" tabIndex={-1} className={`flex-1 focus:outline-none ${isHome ? '' : 'pt-20'}`}>
          {/* Inside main, so the navbar and footer stay put while a lazy page loads. */}
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
        <Footer />
        <ScrollToTop />
        <RouteAnnouncer />
      </div>
      {/* Overlays, above the page: the page curtain, the needle cursor and the first-visit loader. */}
      <ThreadCurtain />
      {finePointer && !reducedMotion && <NeedleCursor />}
      <LoomLoader />
    </SmoothScroll>
  )
}
