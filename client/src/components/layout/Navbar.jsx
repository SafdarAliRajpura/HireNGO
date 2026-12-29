import { Menu, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { navbar } from '../../data/navbar.js'
import { navLinks } from '../../data/navLinks.js'
import useHeaderScroll from '../../hooks/useHeaderScroll.js'
import useMenuLock from '../../hooks/useMenuLock.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { ease } from '../../lib/motion.js'
import { navActions } from '../../lib/navActions.js'
import useSession from '../../session/useSession.js'
import Logo from '../brand/Logo.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'
import ButtonLink from '../ui/ButtonLink.jsx'
import MobileMenu from './MobileMenu.jsx'
import NavAccount from './NavAccount.jsx'
import NavItem from './NavItem.jsx'
import ThemeToggle from './ThemeToggle.jsx'

const MENU_ID = 'mobile-menu'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

const ICON_SWAP =
  'absolute size-5 transition-[opacity,rotate,scale] duration-300 ease-thread motion-reduce:transition-none'

// The bar's two looks: a full-width transparent strip at the top of the page,
// and a floating pill (narrower, lower, shorter) once the page scrolls.
const BAR = {
  flat: { maxWidth: '80rem', marginTop: 0, height: 80 },
  pill: { maxWidth: '72rem', marginTop: 12, height: 64 },
}

export default function Navbar() {
  const location = useLocation()
  const reducedMotion = usePrefersReducedMotion()
  const { scrolled, hidden } = useHeaderScroll()
  const headerRef = useRef(null)
  const menuButtonRef = useRef(null)
  const wasOpen = useRef(false)
  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const actions = navActions(navbar.actions, useSession())

  // The menu remembers which navigation it was opened on, so any route change
  // (a link click, the back button) closes it without an extra effect.
  const [openOnKey, setOpenOnKey] = useState(null)
  const open = openOnKey === location.key
  const closeMenu = useCallback(() => setOpenOnKey(null), [])
  const toggleMenu = () => setOpenOnKey(open ? null : location.key)

  useMenuLock(open, headerRef, closeMenu)

  // On close, focus goes back to the menu button.
  useEffect(() => {
    if (wasOpen.current && !open) menuButtonRef.current?.focus()
    wasOpen.current = open
  }, [open])

  const pill = scrolled && !open
  const visible = !hidden || open || hasKeyboardFocus || accountOpen
  const motionTransition = reducedMotion ? { duration: 0 } : { duration: 0.45, ease }

  // Keep the bar on screen while someone is moving through it with the keyboard.
  const handleFocus = (event) => setHasKeyboardFocus(event.target.matches(':focus-visible'))
  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setHasKeyboardFocus(false)
  }

  return (
    <header
      ref={headerRef}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 pr-[var(--scrollbar-gap,0px)]"
    >
      <motion.div
        initial={false}
        animate={{ y: visible ? 0 : '-150%', paddingLeft: pill ? 12 : 0, paddingRight: pill ? 12 : 0 }}
        transition={motionTransition}
        className="relative z-10"
      >
        <motion.div
          initial={false}
          animate={pill ? BAR.pill : BAR.flat}
          transition={motionTransition}
          data-theme={open ? 'dark' : undefined}
          className="pointer-events-auto relative mx-auto flex items-center justify-between gap-4 px-4 text-fg sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-3 lg:px-5 xl:gap-6 xl:px-8"
        >
          {/* The pill's surface fades in underneath the content. */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ opacity: pill ? 1 : 0 }}
            transition={motionTransition}
            className="absolute inset-0 rounded-full border border-border bg-surface/75 shadow-soft backdrop-blur-xl"
          />

          <ThreadLink
            to="/"
            aria-label={navbar.homeLabel}
            className={`relative flex justify-self-start rounded-full ${FOCUS_RING}`}
          >
            <Logo />
          </ThreadLink>

          <nav aria-label={navbar.desktopNavLabel} className="relative hidden lg:block">
            <ul className="flex items-center gap-0.5 xl:gap-1">
              {navLinks.map((link) => (
                <li key={link.id}>
                  <NavItem link={link} />
                </li>
              ))}
            </ul>
          </nav>

          <div className="relative hidden items-center gap-2 justify-self-end lg:flex xl:gap-3">
            <ThemeToggle />
            {actions.map((action) => (
              <ButtonLink key={action.id} to={action.to} variant={action.variant} className="lg:px-4 xl:px-6">
                {action.label}
              </ButtonLink>
            ))}
            <NavAccount onOpenChange={setAccountOpen} />
          </div>

          <div className="relative flex items-center gap-2 lg:hidden">
            {/* Below lg the theme toggle sits beside the menu button, so the theme can change
                in view of the page. It steps aside while the menu is open (the menu has its own). */}
            <AnimatePresence initial={false}>
              {!open && (
                <motion.div
                  key="theme-toggle"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease }}
                  className="flex"
                >
                  <ThemeToggle />
                </motion.div>
              )}
            </AnimatePresence>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={toggleMenu}
              aria-label={open ? navbar.menu.close : navbar.menu.open}
              aria-expanded={open}
              aria-controls={MENU_ID}
              className={`relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-fg shadow-soft transition-colors hover:border-accent hover:text-accent-ink ${FOCUS_RING}`}
            >
              <Menu className={`${ICON_SWAP} ${open ? 'rotate-90 scale-50 opacity-0' : 'opacity-100'}`} />
              <X className={`${ICON_SWAP} ${open ? 'opacity-100' : '-rotate-90 scale-50 opacity-0'}`} />
            </button>
          </div>
        </motion.div>
      </motion.div>

      <AnimatePresence>{open && <MobileMenu id={MENU_ID} />}</AnimatePresence>
    </header>
  )
}
