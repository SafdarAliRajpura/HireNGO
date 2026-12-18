import { UserRound } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { navbar } from '../../data/navbar.js'
import usePopover from '../../hooks/usePopover.js'
import useSession from '../../session/useSession.js'
import Avatar from '../app/Avatar.jsx'
import NavAccountMember from './NavAccountMember.jsx'
import NavAccountVisitor from './NavAccountVisitor.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

const PANEL = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.15 } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.1 } },
}

/**
 * The account button at the end of the desktop navbar and the panel it opens. Visitors get a
 * person icon and a panel with Sign up and Log in; signed-in people get their avatar and a panel
 * with their workroom and Sign out. While the session loads it holds the button's space empty,
 * so the bar does not shift. A disclosure, like the account menu in the signed-in areas: Tab
 * moves through the panel, and Escape, a click outside or a change of page closes it.
 * onOpenChange(open) lets the navbar stay on screen while the panel is open.
 */
export default function NavAccount({ onOpenChange }) {
  const { status, user } = useSession()
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const panelId = useId()
  const { open, toggle, close } = usePopover(rootRef, buttonRef)
  const [announcement, setAnnouncement] = useState('')
  const copy = navbar.account

  useEffect(() => {
    onOpenChange?.(open)
  }, [open, onOpenChange])

  if (status === 'loading') return <span aria-hidden="true" className="size-11 shrink-0" />

  const signedIn = status === 'signedIn'

  // The same button stays in place when the account changes, so focus can come back to it.
  const handleSignedOut = () => {
    close()
    setAnnouncement(copy.signedOut)
    buttonRef.current?.focus()
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setAnnouncement('')
          toggle()
        }}
        aria-label={signedIn ? copy.memberLabel : copy.visitorLabel}
        aria-expanded={open}
        aria-controls={panelId}
        className={`flex size-11 items-center justify-center rounded-full border border-border bg-surface text-fg shadow-soft transition-colors hover:border-accent hover:text-accent-ink motion-reduce:transition-none ${FOCUS_RING}`}
      >
        {signedIn ? <Avatar user={user} className="size-9" /> : <UserRound className="size-5" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            {...PANEL}
            className="absolute top-full right-0 z-50 mt-3 w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-2 text-fg shadow-lift"
          >
            {signedIn ? <NavAccountMember user={user} onSignedOut={handleSignedOut} /> : <NavAccountVisitor />}
          </motion.div>
        )}
      </AnimatePresence>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}
