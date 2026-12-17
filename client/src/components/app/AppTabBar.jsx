import { Ellipsis } from 'lucide-react'
import { useCallback, useId, useState } from 'react'
import { useLocation } from 'react-router'
import { appShell } from '../../data/appAreas.js'
import { itemHref } from '../../lib/appAreas.js'
import AppNavLink from './AppNavLink.jsx'
import MoreSheet from './MoreSheet.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ink focus-visible:outline-none'

/** True when the current page is an area page that has no tab of its own. */
function isUnderMore(area, pathname) {
  return area.nav.some((item) => {
    if (item.tab || item.to || item.path === '') return false
    const href = itemHref(area, item)
    return pathname === href || pathname.startsWith(`${href}/`)
  })
}

/**
 * The tab bar along the bottom of phones (below 768px): the area's main pages, then "More",
 * which opens a sheet with every page. "More" carries the current-page thread when the page
 * open is one of those without a tab.
 */
export default function AppTabBar({ area }) {
  const [open, setOpen] = useState(false)
  const sheetId = useId()
  const { pathname } = useLocation()
  const close = useCallback(() => setOpen(false), [])
  const tabs = area.nav.filter((item) => item.tab)
  const moreActive = isUnderMore(area, pathname)

  return (
    <>
      <nav
        aria-label={area.navLabel}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="flex">
          {tabs.map((item) => (
            <li key={item.id} className="flex min-w-0 flex-1">
              <AppNavLink area={area} item={item} variant="tab" />
            </li>
          ))}
          <li className="flex min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={sheetId}
              className={`group relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 text-[0.6875rem] leading-tight font-semibold transition-colors duration-200 hover:text-fg motion-reduce:transition-none ${moreActive ? 'text-accent-ink' : 'text-fg-muted'} ${FOCUS_RING}`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-4 top-0 h-0.5 rounded-full bg-accent ${moreActive ? '' : 'opacity-0'}`}
              />
              <Ellipsis className="size-5" />
              {appShell.tabs.more}
            </button>
          </li>
        </ul>
      </nav>
      <MoreSheet id={sheetId} area={area} open={open} onClose={close} />
    </>
  )
}
