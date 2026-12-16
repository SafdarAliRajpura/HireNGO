import { motion } from 'motion/react'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import Knot from './Knot.jsx'

// A thread tied to a knot at the top, its loose end curling. Drawn in a 100 x 200 box.
// All three shapes share the same commands, so motion can morph between them: the top
// stays pinned while the lower control points travel further, like a swinging thread.
const REST = 'M50 0C50 34 50 64 50 94C50 124 51 150 54 170C56 182 64 186 66 178'
const SWING_LEFT = 'M50 0C48 34 42 64 38 94C34 124 32 150 36 170C38 182 46 186 48 178'
const SWING_RIGHT = 'M50 0C52 34 58 64 62 94C66 124 70 150 72 170C74 182 82 186 84 178'

const SWAY = { duration: 3.6, ease: 'easeInOut', repeat: Infinity, repeatType: 'mirror' }

// The marigold thread, with darker dashes on top that suggest the twist of spun yarn.
const STRANDS = [
  { id: 'thread', className: 'stroke-accent', strokeWidth: 4 },
  { id: 'twist', className: 'stroke-indigo', strokeWidth: 1.5, strokeDasharray: '2 6', strokeOpacity: 0.35 },
]

/** A loose marigold thread swaying gently from a knot. Hangs still under reduced motion. */
export default function LooseThread({ className = '' }) {
  const reducedMotion = usePrefersReducedMotion()

  return (
    <span aria-hidden="true" className={`inline-flex flex-col items-center ${className}`}>
      <Knot size="lg" className="z-10" />
      <svg viewBox="0 0 100 200" fill="none" focusable="false" className="-mt-2 h-40 w-20 overflow-visible">
        {STRANDS.map(({ id, ...strand }) =>
          reducedMotion ? (
            <path key={id} d={REST} strokeLinecap="round" {...strand} />
          ) : (
            <motion.path
              key={id}
              initial={{ d: SWING_LEFT }}
              animate={{ d: SWING_RIGHT }}
              transition={SWAY}
              strokeLinecap="round"
              {...strand}
            />
          ),
        )}
      </svg>
    </span>
  )
}
