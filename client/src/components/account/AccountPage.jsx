import { motion } from 'motion/react'
import { fadeUp, stagger } from '../../lib/motion.js'
import Knot from '../thread/Knot.jsx'

/**
 * The frame of the login and account pages: an eyebrow with a knot, a heading whose last words
 * are emphasised, an intro, a card holding `children` (the form), then `after` below the card.
 * wide: room for two choice cards side by side.
 * headingRef: lets a page move focus to the heading when it swaps one step for the next.
 */
export default function AccountPage({ eyebrow, heading, intro, wide = false, headingRef, after, children }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-20 lg:px-8">
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="visible"
        className={`mx-auto ${wide ? 'max-w-xl' : 'max-w-md'}`}
      >
        <motion.p
          variants={fadeUp}
          className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase"
        >
          <Knot size="sm" />
          {eyebrow}
        </motion.p>
        <motion.h1
          ref={headingRef}
          tabIndex={headingRef ? -1 : undefined}
          variants={fadeUp}
          className="mt-4 text-[clamp(2.25rem,5vw,3.25rem)] leading-tight text-balance focus:outline-none"
        >
          {heading.lead} <em>{heading.emphasis}</em>
        </motion.h1>
        {intro && (
          <motion.p variants={fadeUp} className="mt-3 text-fg-muted">
            {intro}
          </motion.p>
        )}

        {children && (
          <motion.div
            variants={fadeUp}
            className="mt-8 rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
          >
            {children}
          </motion.div>
        )}

        {after && (
          <motion.div variants={fadeUp} className="mt-8">
            {after}
          </motion.div>
        )}
      </motion.div>
    </section>
  )
}
