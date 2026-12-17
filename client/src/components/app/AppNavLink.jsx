import { Link, NavLink } from 'react-router'
import { appIconMap } from '../../data/appIconMap.js'
import { itemHref } from '../../lib/appAreas.js'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'
// Tabs sit edge to edge in the tab bar, so their ring goes inside them.
const TAB_FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ink focus-visible:outline-none'

const VARIANTS = {
  // Side rail: a row with an icon and a label; collapsed, only the icon with a tooltip.
  rail: 'h-11 gap-3 rounded-xl text-sm text-fg-muted hover:bg-surface hover:text-fg aria-[current=page]:bg-surface aria-[current=page]:text-fg aria-[current=page]:shadow-soft',
  // Phone sheet: the same row, larger for thumbs.
  sheet: 'h-12 gap-4 rounded-2xl px-4 text-base text-fg-muted hover:bg-bg hover:text-fg aria-[current=page]:bg-bg aria-[current=page]:text-fg',
  // Phone tab bar: an icon over a short label.
  tab: 'min-h-14 min-w-0 flex-1 flex-col justify-center gap-0.5 px-1 pt-1.5 pb-1 text-[0.6875rem] leading-tight text-fg-muted hover:text-fg aria-[current=page]:text-accent-ink',
}

// The marigold thread that marks the current page: down the left edge of a row, along the top of a tab.
const THREAD = {
  rail: 'inset-y-2.5 left-0 w-1',
  sheet: 'inset-y-3 left-0 w-1',
  tab: 'inset-x-4 top-0 h-0.5',
}

/**
 * One navigation item of a signed-in area. Items inside the area are NavLinks that mark the
 * current page with aria-current and a marigold thread; an item with `to` links out of the area.
 * collapsed (rail only) hides the label visually and shows it as a tooltip on hover and focus.
 */
export default function AppNavLink({ area, item, variant = 'rail', collapsed = false, onClick }) {
  const Icon = appIconMap[item.icon]
  const Component = item.to ? Link : NavLink
  const label = variant === 'tab' ? (item.short ?? item.label) : item.label
  const layout = variant === 'rail' ? (collapsed ? 'justify-center px-0' : 'px-3') : ''

  return (
    <Component
      to={itemHref(area, item)}
      end={item.to ? undefined : item.path === ''}
      onClick={onClick}
      className={`group relative flex items-center font-semibold transition-colors duration-200 motion-reduce:transition-none ${VARIANTS[variant]} ${layout} ${variant === 'tab' ? TAB_FOCUS_RING : FOCUS_RING}`}
    >
      <span
        aria-hidden="true"
        className={`absolute rounded-full bg-accent opacity-0 transition-opacity duration-200 group-aria-[current=page]:opacity-100 motion-reduce:transition-none ${THREAD[variant]}`}
      />
      {Icon && <Icon className={variant === 'tab' ? 'size-5' : 'size-5 shrink-0'} />}
      <span className={collapsed ? 'sr-only' : 'max-w-full truncate'}>{label}</span>
      {collapsed && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 rounded-lg bg-fg px-2.5 py-1 text-xs whitespace-nowrap text-bg opacity-0 shadow-lift transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
        >
          {item.label}
        </span>
      )}
    </Component>
  )
}
