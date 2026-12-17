import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { appShell } from '../../data/appAreas.js'
import AppNavLink from './AppNavLink.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * The side rail, from 768px up: the area's pages, with Settings at the bottom.
 * collapsed shows icons only. canCollapse (1024px and up) adds the button that toggles it.
 */
export default function AppRail({ area, collapsed, canCollapse, onToggle }) {
  const main = area.nav.filter((item) => !item.footer)
  const footer = area.nav.filter((item) => item.footer)
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const toggleLabel = collapsed ? appShell.rail.expand : appShell.rail.collapse

  return (
    <nav
      aria-label={area.navLabel}
      className={`sticky top-16 hidden h-[calc(100dvh-4rem)] shrink-0 flex-col border-r border-border transition-[width] duration-200 ease-thread motion-reduce:transition-none md:flex ${collapsed ? 'w-[4.5rem]' : 'w-64'}`}
    >
      {/* Collapsed, the list must not scroll: a scrolling box would clip the tooltips beside it. */}
      <ul className={`flex flex-1 flex-col gap-1 p-3 ${collapsed ? '' : 'overflow-y-auto'}`}>
        {main.map((item) => (
          <li key={item.id}>
            <AppNavLink area={area} item={item} collapsed={collapsed} />
          </li>
        ))}
      </ul>
      {(footer.length > 0 || canCollapse) && (
        <ul className="flex flex-col gap-1 border-t border-border p-3">
          {footer.map((item) => (
            <li key={item.id}>
              <AppNavLink area={area} item={item} collapsed={collapsed} />
            </li>
          ))}
          {canCollapse && (
            <li>
              <button
                type="button"
                onClick={onToggle}
                aria-label={toggleLabel}
                title={toggleLabel}
                className={`flex h-11 w-full items-center rounded-xl text-fg-muted transition-colors duration-200 hover:bg-surface hover:text-fg motion-reduce:transition-none ${collapsed ? 'justify-center' : 'gap-3 px-3'} ${FOCUS_RING}`}
              >
                <ToggleIcon className="size-5 shrink-0" />
                {!collapsed && (
                  <span aria-hidden="true" className="text-sm font-semibold">
                    {toggleLabel}
                  </span>
                )}
              </button>
            </li>
          )}
        </ul>
      )}
    </nav>
  )
}
