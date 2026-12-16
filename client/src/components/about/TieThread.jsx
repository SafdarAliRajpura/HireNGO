import { motion } from 'motion/react'
import { ease } from '../../lib/motion.js'

// The tying thread on a 140 x 200 grid (cards side by side): it leaves the mission card on the
// left, loops over itself around the knot and enters the vision card on the right.
const THREAD =
  'M8 62C34 62 52 70 64 90C72 104 88 116 82 126C76 136 56 130 58 113C60 96 82 96 92 108C104 122 114 138 132 138'
const ENDS = [
  [8, 62],
  [132, 138],
]
const KNOT = [72, 112]
// The same thread turned on its side for stacked cards (x and y swapped).
const swap = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, '$2 $1')

/**
 * The marigold thread between the mission and vision cards: it leaves one card, loops over
 * itself around a knot and enters the other, drawn as it scrolls into view. Centred on its
 * positioned parent. vertical: for stacked cards (below md).
 */
export default function TieThread({ vertical = false, reducedMotion = false }) {
  const draw = reducedMotion
    ? {}
    : {
        initial: { pathLength: 0 },
        whileInView: { pathLength: 1 },
        viewport: { once: true, amount: 0.8 },
        transition: { duration: 1.4, ease },
      }
  const tie = reducedMotion
    ? {}
    : {
        initial: { scale: 0, opacity: 0 },
        whileInView: { scale: 1, opacity: 1 },
        viewport: { once: true, amount: 0.8 },
        transition: { delay: 1.1, type: 'spring', stiffness: 260, damping: 14 },
      }
  const point = ([x, y]) => (vertical ? [y, x] : [x, y])
  const [knotX, knotY] = point(KNOT)

  return (
    <svg
      viewBox={vertical ? '0 0 200 140' : '0 0 140 200'}
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 overflow-visible ${
        vertical ? 'h-[140px] w-[200px] md:hidden' : 'hidden h-[200px] w-[140px] md:block'
      }`}
    >
      {ENDS.map((end) => {
        const [x, y] = point(end)
        return <circle key={`${x}-${y}`} cx={x} cy={y} r="3" className="fill-accent" />
      })}
      <motion.path
        d={vertical ? swap(THREAD) : THREAD}
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-accent"
        {...draw}
      />
      <motion.g style={{ transformOrigin: `${knotX}px ${knotY}px` }} {...tie}>
        <circle cx={knotX} cy={knotY} r="12" className="fill-accent/20" />
        <circle cx={knotX} cy={knotY} r="6" className="fill-accent" />
      </motion.g>
    </svg>
  )
}
