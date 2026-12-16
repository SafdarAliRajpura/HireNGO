import { motion } from 'motion/react'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { ease } from '../../lib/motion.js'

// A thread that comes in from the left, loops over itself into an overhand knot and runs on.
const THREAD = 'M2 19C9 19 13 17 16 13C19 9 25 6 26.5 11C28 16 21 19.5 17.5 15.5C14 11.5 19 7.5 23 10C26 12 29 19 38 19'

/** A small marigold knot that ties itself: the thread draws in, then the knot pulls tight. */
export default function TyingKnot({ className = '' }) {
  const reducedMotion = usePrefersReducedMotion()
  const draw = reducedMotion
    ? {}
    : { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 1.1, ease } }
  const tighten = reducedMotion
    ? {}
    : {
        initial: { scale: 0, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        transition: { delay: 0.95, duration: 0.35, ease },
      }

  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 40 28" fill="none" className={`text-accent ${className}`}>
      <motion.path
        d={THREAD}
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...draw}
      />
      <motion.circle cx="21.5" cy="12.5" r="2.4" fill="currentColor" {...tighten} />
    </svg>
  )
}
