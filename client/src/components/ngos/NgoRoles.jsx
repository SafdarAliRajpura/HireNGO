import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { ngoProfile } from '../../data/ngos.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import JobCard from '../jobs/JobCard.jsx'
import JobsMessage from '../jobs/JobsMessage.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'

const copy = ngoProfile.roles
const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/** The NGO's open roles as cards on a band, or a loose thread when it has none open. */
export default function NgoRoles({ name, roles }) {
  const headingId = useId()
  const heading = copy.heading(name)

  return (
    <section aria-labelledby={headingId} className="bg-band py-20 md:py-28">
      <div className={WRAPPER}>
        <motion.div variants={stagger} {...reveal} className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="min-w-0">
            <motion.p variants={fadeUp} className="text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
              {copy.eyebrow}
            </motion.p>
            <motion.h2 variants={fadeUp} id={headingId} className="mt-4 text-balance break-words">
              {heading.lead} <em>{heading.emphasis}</em>
            </motion.h2>
          </div>
          {roles.length > 0 && (
            <motion.div variants={fadeUp}>
              <ThreadLink
                to="/jobs"
                className={`group inline-flex items-center gap-2 rounded-full py-1 font-semibold text-accent-ink ${FOCUS_RING}`}
              >
                {copy.all}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
              </ThreadLink>
            </motion.div>
          )}
        </motion.div>

        {roles.length > 0 ? (
          <motion.ul variants={stagger} {...reveal} className="mt-10 grid gap-6 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
            {roles.map((role) => (
              <motion.li key={role._id} variants={fadeUp}>
                <JobCard job={role} />
              </motion.li>
            ))}
          </motion.ul>
        ) : (
          <JobsMessage
            as="h3"
            heading={copy.none.heading}
            body={copy.none.body}
            action={{ label: copy.none.action, to: '/jobs' }}
          />
        )}
      </div>
    </section>
  )
}
