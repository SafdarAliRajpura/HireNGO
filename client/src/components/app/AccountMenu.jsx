import { Globe, LoaderCircle, LogOut, Settings } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { appShell } from '../../data/appAreas.js'
import { itemHref } from '../../lib/appAreas.js'
import useSession from '../../session/useSession.js'
import Avatar from './Avatar.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

const ROW = `flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-fg transition-colors duration-150 hover:bg-bg motion-reduce:transition-none ${FOCUS_RING}`

const PANEL = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.15 } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.1 } },
}

/**
 * The avatar button in the top bar and the panel it opens: who is signed in, Settings, a link
 * to the public site and Sign out. A disclosure, not a menu widget: Tab moves through the
 * panel, and Escape, a click outside or opening another page closes it.
 */
export default function AccountMenu({ area }) {
  const { user, signOut } = useSession()
  const location = useLocation()
  const panelId = useId()
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const [signOutState, setSignOutState] = useState('idle') // 'idle' | 'busy' | 'failed'

  // The panel remembers the navigation it was opened on, so any change of page closes it.
  const [openOnKey, setOpenOnKey] = useState(null)
  const open = openOnKey === location.key
  const settings = area.nav.find((item) => item.id === 'settings')
  const copy = appShell.account

  useEffect(() => {
    if (!open) return undefined
    const handlePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpenOnKey(null)
    }
    const handleKey = (event) => {
      if (event.key !== 'Escape') return
      setOpenOnKey(null)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  async function handleSignOut() {
    if (signOutState === 'busy') return
    setSignOutState('busy')
    try {
      // On success the session changes and the area sends the person to the login page.
      await signOut()
    } catch {
      setSignOutState('failed')
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpenOnKey(open ? null : location.key)}
        aria-label={copy.label}
        aria-expanded={open}
        aria-controls={panelId}
        className={`flex size-11 items-center justify-center rounded-full border border-border bg-surface shadow-soft transition-colors hover:border-accent ${FOCUS_RING}`}
      >
        <Avatar user={user} className="size-9" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            {...PANEL}
            className="absolute top-full right-0 z-50 mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-2 shadow-lift"
          >
            <div className="flex items-center gap-3 px-3 py-2">
              <Avatar user={user} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.name}</p>
                <p className="truncate text-sm text-fg-muted">{user.email}</p>
              </div>
            </div>
            <p className="px-3 pb-2 text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
              {copy.types[user.accountType]}
            </p>
            <ul className="flex flex-col gap-0.5 border-t border-border pt-2">
              {settings && (
                <li>
                  <Link to={itemHref(area, settings)} className={ROW}>
                    <Settings className="size-4 shrink-0 text-fg-muted" />
                    {copy.settings}
                  </Link>
                </li>
              )}
              <li>
                <Link to="/" className={ROW}>
                  <Globe className="size-4 shrink-0 text-fg-muted" />
                  {copy.publicSite}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-disabled={signOutState === 'busy' || undefined}
                  className={`${ROW} aria-disabled:cursor-wait`}
                >
                  {signOutState === 'busy' ? (
                    <LoaderCircle className="size-4 shrink-0 text-fg-muted motion-safe:animate-spin" />
                  ) : (
                    <LogOut className="size-4 shrink-0 text-fg-muted" />
                  )}
                  {signOutState === 'busy' ? copy.signingOut : copy.signOut}
                </button>
              </li>
            </ul>
            <p aria-live="polite" className="px-3 text-sm text-madder empty:hidden">
              {signOutState === 'failed' ? copy.signOutFailed : ''}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
