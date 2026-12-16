import { motion } from 'motion/react'
import { useId } from 'react'
import { WARP_LEFT, WARP_RIGHT, WEFT } from '../brand/logoMark.js'

const EASE = [0.65, 0, 0.35, 1]
const OUTLINE = { fill: 'none', strokeWidth: 1.1, strokeLinejoin: 'round', className: 'stroke-accent' }

/**
 * The logo mark drawn by a single marigold thread for the loading screen (about 900ms after
 * `delay` seconds): the thread traces each warp, the warps fill in, then the weft is pulled
 * across. className sets the size (size-24 by default).
 */
export default function LoomMark({ delay = 0, className = 'size-24' }) {
  const weftClipId = `weft-${useId().replace(/:/g, '')}`

  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false" className={`overflow-visible ${className}`}>
      {/* The weft is revealed left to right by a growing clip, not drawn with a dash: a dashed
          round-capped stroke shows a stray dot at its far end while it draws. */}
      <defs>
        <clipPath id={weftClipId}>
          <motion.rect
            x="0"
            y="0"
            height="40"
            initial={{ width: 0 }}
            animate={{ width: 40 }}
            transition={{ duration: 0.4, delay: delay + 0.5, ease: EASE }}
          />
        </clipPath>
      </defs>
      {[WARP_LEFT, WARP_RIGHT].map((path, index) => (
        <g key={path}>
          <motion.path
            d={path}
            className="fill-fg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, delay: delay + 0.5 + index * 0.08, ease: EASE }}
          />
          <motion.path
            d={path}
            {...OUTLINE}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, delay: delay + index * 0.08, ease: EASE }}
          />
        </g>
      ))}
      <path
        d={WEFT}
        fill="none"
        strokeWidth="4.5"
        strokeLinecap="round"
        className="stroke-accent"
        clipPath={`url(#${weftClipId})`}
      />
    </svg>
  )
}
