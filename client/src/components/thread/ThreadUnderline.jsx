import { motion } from 'motion/react'
import useLoaderDone from '../../hooks/useLoaderDone.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { ease } from '../../lib/motion.js'

// A slightly uneven stroke, like a thread laid by hand.
const PATH = 'M3 14.5C34 8 66 18.5 100 12.5S164 7 197 12'
const UNDRAWN = { pathLength: 0, opacity: 0 }

// Reduced motion: shown already drawn. While the loading screen is up: held undrawn.
function getDrawProps(reducedMotion, loaderDone, delay) {
  if (reducedMotion) return {}
  if (!loaderDone) return { initial: UNDRAWN, animate: UNDRAWN }
  return {
    initial: UNDRAWN,
    whileInView: { pathLength: 1, opacity: 1 },
    viewport: { once: true, amount: 0.6 },
    transition: {
      pathLength: { duration: 1.1, ease, delay },
      opacity: { duration: 0.2, delay },
    },
  }
}

/**
 * Wraps a heading word and draws a marigold thread under it when it scrolls into view.
 * It waits while the loading screen is up, so it draws in view. With reduced motion the
 * thread is simply shown, already drawn.
 */
export default function ThreadUnderline({ children, className = '', delay = 0.3 }) {
  const reducedMotion = usePrefersReducedMotion()
  const loaderDone = useLoaderDone()
  const drawProps = getDrawProps(reducedMotion, loaderDone, delay)

  return (
    <span className={`relative inline-block ${className}`}>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 200 22"
        preserveAspectRatio="none"
        fill="none"
        className="pointer-events-none absolute -bottom-[0.16em] -left-[2%] h-[0.38em] w-[104%] overflow-visible text-accent"
      >
        <motion.path
          d={PATH}
          stroke="currentColor"
          strokeWidth={5}
          strokeLinecap="round"
          {...drawProps}
        />
      </svg>
      <span className="relative">{children}</span>
    </span>
  )
}
