import { Bookmark, CircleAlert, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { areaRoots } from '../../data/areaRoots.js'
import { savedRoles } from '../../data/savedRoles.js'
import { SAVED_PAGE } from '../../lib/savedRoles.js'
import ThreadLink from '../transitions/ThreadLink.jsx'

const copy = savedRoles.notices
const SHOWN_FOR_MS = 6000
const EASE = [0.22, 1, 0.36, 1]
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * The short message after saving or unsaving a role, low on the screen for six seconds: what
 * happened, a link to the saved roles after a save, and a close button. Screen readers hear it
 * through the live region, which stays in the page. In the job seeker's workroom it sits above
 * the phone tab bar. Reduced motion keeps only the fade (MotionConfig in App.jsx).
 */
export default function SavedNotice({ notice, onDismiss }) {
  const { pathname } = useLocation()
  const inWorkroom = pathname === areaRoots.talent || pathname.startsWith(`${areaRoots.talent}/`)
  const showLink = notice?.link && pathname !== SAVED_PAGE

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(onDismiss, SHOWN_FOR_MS)
    return () => clearTimeout(timer)
  }, [notice, onDismiss])

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4 ${
        inWorkroom ? 'bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-6' : 'bottom-[max(1.5rem,env(safe-area-inset-bottom))]'
      }`}
    >
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-border bg-surface py-2 pr-2 pl-4 text-sm text-fg shadow-lift"
          >
            {notice.tone === 'error' ? (
              <CircleAlert className="size-4 shrink-0 text-madder" />
            ) : (
              <Bookmark className="size-4 shrink-0 text-accent-ink" fill="currentColor" />
            )}
            <p className="min-w-0 flex-1 py-1.5">{notice.text}</p>
            {showLink && (
              <ThreadLink
                to={SAVED_PAGE}
                onClick={onDismiss}
                className={`shrink-0 rounded-full px-2 py-1.5 font-semibold whitespace-nowrap text-accent-ink underline-offset-4 hover:underline ${FOCUS_RING}`}
              >
                {copy.view}
              </ThreadLink>
            )}
            <button
              type="button"
              onClick={onDismiss}
              aria-label={copy.dismiss}
              className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none ${FOCUS_RING}`}
            >
              <X className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
