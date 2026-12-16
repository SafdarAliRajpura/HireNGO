import { motion } from 'motion/react'
import { useId } from 'react'
import { fadeUp, reveal } from '../../lib/motion.js'
import Knot from '../thread/Knot.jsx'

/**
 * One part of a role's description. Paragraphs render as text; a list renders as knots tied
 * along a stitched thread; chips render as small skill pills. Renders nothing when empty.
 */
export default function DetailSection({ title, paragraphs, items, chips }) {
  const headingId = useId()
  if (!paragraphs?.length && !items?.length && !chips?.length) return null

  return (
    <motion.section variants={fadeUp} {...reveal} aria-labelledby={headingId}>
      <h2 id={headingId} className="text-2xl sm:text-3xl">
        {title}
      </h2>

      {paragraphs?.map((paragraph) => (
        <p key={paragraph} className="mt-4 text-fg-muted">
          {paragraph}
        </p>
      ))}

      {items?.length > 0 && (
        <ul className="relative mt-5 space-y-4 pl-8">
          {/* The thread the knots are tied along. */}
          <span
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-[5px] border-l-2 border-dashed border-accent/50"
          />
          {items.map((item) => (
            <li key={item} className="relative text-fg">
              <Knot size="md" pulse="once" className="absolute top-[0.45em] -left-8" />
              {item}
            </li>
          ))}
        </ul>
      )}

      {chips?.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <li
              key={chip}
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-semibold text-fg"
            >
              {chip}
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  )
}
