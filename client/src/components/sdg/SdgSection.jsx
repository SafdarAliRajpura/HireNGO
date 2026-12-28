import { motion } from 'motion/react'
import { useId } from 'react'
import { fadeUp, reveal } from '../../lib/motion.js'
import { sortSdgs } from '../../lib/sdgs.js'
import SdgTag from './SdgTag.jsx'

/**
 * A part of a role's or an NGO's page listing its UN goals as chips, under a heading, with an
 * optional line about the goals below. Renders nothing without goals.
 */
export default function SdgSection({ title, ids, note }) {
  const headingId = useId()
  const goals = sortSdgs(ids ?? [])
  if (goals.length === 0) return null

  return (
    <motion.section variants={fadeUp} {...reveal} aria-labelledby={headingId}>
      <h2 id={headingId} className="text-2xl sm:text-3xl">
        {title}
      </h2>
      <ul className="mt-5 flex flex-wrap gap-2">
        {goals.map((id) => (
          <li key={id}>
            <SdgTag id={id} size="md" />
          </li>
        ))}
      </ul>
      {note && <p className="mt-4 text-sm text-fg-muted">{note}</p>}
    </motion.section>
  )
}
