import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import LoomMark from './LoomMark.jsx'

const SESSION_KEY = 'hirengo:loom-loader'
const EASE = [0.65, 0, 0.35, 1]
// The mark takes about 900ms to draw; then the two halves part for 500ms.
const PART_AT = 0.95
const PART_FOR = 0.5
// A hard stop: the loader never stays longer than this, whatever happens.
const MAX_MS = 1600

// First visit of this browser session only, never for reduced motion or a back/forward visit.
function shouldShow() {
  if (typeof window === 'undefined') return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  if (performance.getEntriesByType?.('navigation')[0]?.type === 'back_forward') return false
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === null
  } catch {
    return false // storage blocked: skip rather than show it on every visit
  }
}

/**
 * The first-visit loader: a khadi screen (indigo at night) where a marigold thread draws the
 * logo mark, then the screen parts down the middle and both halves slide away (1.45s in all,
 * never more than 1.6s). The page renders underneath from the start, so nothing waits on it.
 * Skipped for reduced motion and removed at once if the page comes back from the
 * back/forward cache.
 */
export default function LoomLoader() {
  const [visible, setVisible] = useState(shouldShow)
  const [parting, setParting] = useState(false)

  useEffect(() => {
    if (!visible) return undefined
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1')
    } catch {
      // storage blocked: nothing to remember
    }
    const hide = () => setVisible(false)
    // Clicks pass through once the halves start to part.
    const parts = setTimeout(() => setParting(true), PART_AT * 1000)
    const limit = setTimeout(hide, MAX_MS)
    const handlePageShow = (event) => {
      if (event.persisted) hide()
    }
    window.addEventListener('pageshow', handlePageShow)
    return () => {
      clearTimeout(parts)
      clearTimeout(limit)
      window.removeEventListener('pageshow', handlePageShow)
    }
  }, [visible])

  if (!visible) return null

  const part = (direction) => ({
    initial: { x: 0 },
    animate: { x: direction === 'left' ? '-100%' : '100%' },
    transition: { delay: PART_AT, duration: PART_FOR, ease: EASE },
  })

  return (
    <div aria-hidden="true" className={`fixed inset-0 z-[105] ${parting ? 'pointer-events-none' : ''}`}>
      {/* The left half overlaps the right by 1px, so no seam shows down the middle. */}
      <motion.div
        {...part('left')}
        className="absolute inset-y-0 left-0 w-[calc(50%+1px)] overflow-hidden bg-bg"
      >
        <LoomMark className="absolute top-1/2 left-[50vw] -translate-x-1/2 -translate-y-1/2" />
      </motion.div>
      <motion.div
        {...part('right')}
        onAnimationComplete={() => setVisible(false)}
        className="absolute inset-y-0 right-0 left-1/2 overflow-hidden bg-bg"
      >
        <LoomMark className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2" />
      </motion.div>
    </div>
  )
}
