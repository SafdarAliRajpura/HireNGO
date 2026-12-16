import { motion } from 'motion/react'
import { WARP_LEFT, WARP_RIGHT, WEFT } from '../brand/logoMark.js'

const EASE = [0.65, 0, 0.35, 1]
const OUTLINE = { fill: 'none', strokeWidth: 1.1, strokeLinejoin: 'round', className: 'stroke-accent' }

/**
 * The logo mark drawn by a single marigold thread for the first-visit loader (about 900ms):
 * the thread traces each warp, the warps fill in, then the weft is pulled across.
 */
export default function LoomMark({ className = '' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false" className={`size-24 overflow-visible ${className}`}>
      {[WARP_LEFT, WARP_RIGHT].map((path, index) => (
        <g key={path}>
          <motion.path
            d={path}
            className="fill-fg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.5 + index * 0.08, ease: EASE }}
          />
          <motion.path
            d={path}
            {...OUTLINE}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, delay: index * 0.08, ease: EASE }}
          />
        </g>
      ))}
      <motion.path
        d={WEFT}
        fill="none"
        strokeWidth="4.5"
        strokeLinecap="round"
        className="stroke-accent"
        // Hidden until it starts: a round-capped thread of length 0 still shows dots at its ends.
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.5, ease: EASE, opacity: { duration: 0.01, delay: 0.5 } }}
      />
    </svg>
  )
}
