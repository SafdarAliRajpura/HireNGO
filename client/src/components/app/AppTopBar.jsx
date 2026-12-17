import { Link } from 'react-router'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import Logo from '../brand/Logo.jsx'
import ThemeToggle from '../layout/ThemeToggle.jsx'
import AccountMenu from './AccountMenu.jsx'
import AppSearch from './AppSearch.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * The bar across the top of every signed-in page: the logo (home of the area) with the area's
 * name, the area's search from 768px up, the theme switch and the account menu.
 */
export default function AppTopBar({ area }) {
  // Phones keep the logo mark only, so everything fits at 360px.
  const showWordmark = useMediaQuery('(min-width: 640px)')

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-bg/85 backdrop-blur-md">
      <div className="flex h-full items-center gap-3 px-4 sm:px-6">
        <Link to={area.base} aria-label={area.homeLabel} className={`flex shrink-0 rounded-full ${FOCUS_RING}`}>
          <Logo showWordmark={showWordmark} />
        </Link>
        <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-[0.6875rem] font-semibold tracking-[0.2em] text-accent-ink uppercase">
          {area.label}
        </span>

        <div className="flex min-w-0 flex-1 justify-center">
          {area.search && <AppSearch search={area.search} className="hidden w-full max-w-md md:block" />}
        </div>

        <ThemeToggle />
        <AccountMenu area={area} />
      </div>
    </header>
  )
}
