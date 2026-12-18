import { motion, useIsPresent } from 'motion/react'
import { useEffect, useRef } from 'react'
import { navbar } from '../../data/navbar.js'
import { navLinks } from '../../data/navLinks.js'
import { site } from '../../data/site.js'
import { ease, fadeUp } from '../../lib/motion.js'
import { navActions } from '../../lib/navActions.js'
import useSession from '../../session/useSession.js'
import WovenPattern from '../thread/WovenPattern.jsx'
import ButtonLink from '../ui/ButtonLink.jsx'
import MenuAccount from './MenuAccount.jsx'
import NavItem from './NavItem.jsx'
import ThemeToggle from './ThemeToggle.jsx'

const LIST = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
}

const FOOTER = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease, delay: 0.1 + navLinks.length * 0.08 } },
}

/**
 * The full-screen menu below lg. Always indigo with khadi text: data-theme="dark" scopes the
 * night colours to this overlay in both themes. Rendered inside the header (under its bar) by
 * Navbar, which handles opening, closing, scroll locking and focus trapping. Above the
 * call-to-action buttons sits the account: Log in and Sign up, or who is signed in.
 */
export default function MobileMenu({ id }) {
  const rootRef = useRef(null)
  const firstLinkRef = useRef(null)
  const isPresent = useIsPresent()
  const actions = navActions(navbar.actions, useSession())

  useEffect(() => {
    firstLinkRef.current?.focus()
  }, [])

  // While it fades out after closing, nothing inside can take focus or clicks.
  useEffect(() => {
    if (rootRef.current) rootRef.current.inert = !isPresent
  }, [isPresent])

  return (
    <motion.div
      ref={rootRef}
      id={id}
      data-theme="dark"
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease }}
      className="pointer-events-auto fixed inset-0 overflow-y-auto overscroll-contain bg-indigo text-fg"
    >
      <WovenPattern color="var(--fg)" weftColor="var(--accent)" opacity={0.045} />
      <div className="relative flex min-h-full flex-col px-6 pt-28 pb-8 sm:px-10">
        <nav aria-label={navbar.mobileNavLabel}>
          <motion.ul variants={LIST} initial="hidden" animate="visible" className="flex flex-col gap-3">
            {navLinks.map((link, index) => (
              <motion.li key={link.id} variants={fadeUp}>
                <NavItem link={link} look="menu" linkRef={index === 0 ? firstLinkRef : undefined} />
              </motion.li>
            ))}
          </motion.ul>
        </nav>

        <motion.div variants={FOOTER} initial="hidden" animate="visible" className="mt-auto pt-12">
          <MenuAccount />
          <div className="mt-3 grid grid-cols-2 gap-3 sm:flex">
            {actions.map((action) => (
              <ButtonLink key={action.id} to={action.to} variant={action.variant}>
                {action.label}
              </ButtonLink>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-6">
            <p className="text-sm text-fg-muted">{site.statement}</p>
            <ThemeToggle />
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
}
