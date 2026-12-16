import { motion } from 'motion/react'
import { useState } from 'react'

const COUNT = 18
const EASE = [0.65, 0, 0.35, 1]

/** Steady 0 to 1 values, so the threads fall the same way on every visit. */
function seeded(index, salt) {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return value - Math.floor(value)
}

const round = (value) => Math.round(value * 10) / 10

/**
 * Threads that start beyond the screen edges and spiral in toward the centre, like fibres
 * being spun onto a spindle. Every fourth one is marigold.
 */
function buildThreads(width, height) {
  const cx = width / 2
  const cy = height / 2
  const reach = Math.hypot(width, height) / 2 + 24

  return Array.from({ length: COUNT }, (_, index) => {
    const angle = (index / COUNT) * Math.PI * 2 + (seeded(index, 1) - 0.5) * 0.3
    const at = (radius, turn) =>
      `${round(cx + Math.cos(angle + turn) * radius)} ${round(cy + Math.sin(angle + turn) * radius)}`
    return {
      d: `M${at(reach, 0)}C${at(reach * 0.62, 0.75)} ${at(reach * 0.2, 1.45)} ${at(4 + seeded(index, 2) * 6, 1.9)}`,
      accent: index % 4 === 0,
      opacity: 0.25 + seeded(index, 3) * 0.45,
      delay: seeded(index, 4) * 0.22,
    }
  })
}

/**
 * The loading screen's opening: threads spiral in from the edges, then the knot at the centre
 * pulls them in, tail last (about 1.4s in all). Fills its positioned parent.
 */
export default function LoaderThreads() {
  const [size] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }))
  const [threads] = useState(() => buildThreads(size.width, size.height))

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${size.width} ${size.height}`}
      fill="none"
      className="absolute inset-0 size-full"
    >
      {threads.map((thread) => (
        <motion.path
          key={thread.d}
          d={thread.d}
          strokeWidth={thread.accent ? 1.6 : 1.1}
          className={thread.accent ? 'stroke-accent' : 'stroke-fg'}
          style={{ opacity: thread.opacity }}
          // Drawn in from the edge, then pulled into the centre: the visible piece slides along.
          initial={{ pathLength: 0, pathOffset: 0 }}
          animate={{ pathLength: [0, 1, 0], pathOffset: [0, 0, 1] }}
          transition={{ duration: 1.15, delay: 0.1 + thread.delay, times: [0, 0.55, 1], ease: [EASE, EASE] }}
        />
      ))}
    </svg>
  )
}
