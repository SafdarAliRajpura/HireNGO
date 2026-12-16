import { motion } from 'motion/react'
import { fadeUp, stagger } from '../../lib/motion.js'
import LooseThread from '../thread/LooseThread.jsx'
import ButtonLink from '../ui/ButtonLink.jsx'

const BUTTON =
  'thread-shine inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-indigo focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * A loose thread with a short message and one action, for empty results, errors and missing roles.
 * heading: { lead, emphasis }. action: { label, onClick } for a button or { label, to } for a link.
 * as: the heading level ('h1' when the message is the whole page, 'h2' inside one).
 */
export default function JobsMessage({ heading, body, action, as: Heading = 'h2', role }) {
  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="visible"
      role={role}
      className="flex flex-col items-center py-10 text-center md:py-16"
    >
      <motion.div variants={fadeUp}>
        <LooseThread />
      </motion.div>
      <motion.div variants={fadeUp}>
        <Heading className="mt-2 text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight text-balance">
          {heading.lead} <em>{heading.emphasis}</em>
        </Heading>
      </motion.div>
      <motion.p variants={fadeUp} className="mt-3 max-w-md text-fg-muted">
        {body}
      </motion.p>
      {action && (
        <motion.div variants={fadeUp} className="mt-8">
          {action.to ? (
            <ButtonLink to={action.to}>{action.label}</ButtonLink>
          ) : (
            <button type="button" onClick={action.onClick} className={BUTTON}>
              {action.label}
            </button>
          )}
        </motion.div>
      )}
    </motion.div>
  )
}
