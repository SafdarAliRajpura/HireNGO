import { motion, useTransform } from 'motion/react'
import { loader } from '../../data/loader.js'

/**
 * The loading screen's progress: a marigold thread spun along a faint track, with a knot
 * riding its tip and the percentage beside it. progress is a motion value from 0 to 1.
 */
export default function LoaderProgress({ progress, delay = 0 }) {
  const percent = useTransform(progress, (value) => `${Math.round(value * 100)}%`)
  const tip = useTransform(progress, (value) => `${value * 100}%`)

  return (
    <motion.div
      className="mt-8 flex items-center gap-3 text-[0.6875rem] font-semibold tracking-[0.2em] text-fg-muted uppercase"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, delay }}
    >
      <span>{loader.progressLabel}</span>
      <span className="relative h-px w-28 bg-fg/15 sm:w-36">
        <motion.span className="absolute inset-0 origin-left bg-accent" style={{ scaleX: progress }} />
        <motion.span
          className="absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-knot"
          style={{ left: tip }}
        />
      </span>
      <motion.span className="w-9 text-right tabular-nums">{percent}</motion.span>
    </motion.div>
  )
}
