import { motion } from 'motion/react'
import { ease } from '../../lib/motion.js'
import StitchLine from '../thread/StitchLine.jsx'

/**
 * The completeness meter as a thread on a loom: one length for each item of the checklist,
 * as long as its points. Items that are in are woven in marigold; missing ones are still a
 * stitch. Decorative, so screen readers skip it; the card says the same in words. The threads
 * pull in one after another, and appear at once under reduced motion.
 */
export default function ProfileLoom({ checklist }) {
  return (
    <div aria-hidden="true" className="flex items-center gap-1.5">
      {checklist.map((entry, index) => (
        <span key={entry.item} className="relative flex h-2.5 basis-0 items-center" style={{ flexGrow: entry.points }}>
          <StitchLine className="text-fg-muted/50" dash={4} />
          {entry.done && (
            <motion.span
              className="absolute inset-0 origin-left rounded-full bg-accent shadow-knot"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.35 + index * 0.08, duration: 0.6, ease }}
            />
          )}
        </span>
      ))}
    </div>
  )
}
