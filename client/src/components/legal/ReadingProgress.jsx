import { motion, useScroll } from 'motion/react'
import useHeaderScroll from '../../hooks/useHeaderScroll.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { ease } from '../../lib/motion.js'

// The navbar's height. The thread sits just under it, and rises to the top edge when the
// navbar slides away on a downward scroll (same rule and timing as the navbar itself).
const NAVBAR_HEIGHT = 80

/**
 * A 2px marigold thread across the top of the screen that grows from the left as you read
 * through `targetRef` (from its top reaching the navbar to its end reaching the bottom of
 * the screen). It only moves with your own scrolling, so it stays on for reduced motion.
 */
export default function ReadingProgress({ targetRef }) {
  const reducedMotion = usePrefersReducedMotion()
  const { hidden } = useHeaderScroll()
  const { scrollYProgress } = useScroll({ target: targetRef, offset: ['start 96px', 'end end'] })

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-accent"
      style={{ scaleX: scrollYProgress }}
      initial={false}
      animate={{ y: hidden ? 0 : NAVBAR_HEIGHT }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.45, ease }}
    />
  )
}
