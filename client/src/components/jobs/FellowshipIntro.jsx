import { ArrowRight, IndianRupee, Sprout, UsersRound } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { fellowshipsPage } from '../../data/fellowships.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import StitchLine from '../thread/StitchLine.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'

const copy = fellowshipsPage.intro
const ICONS = { stipend: IndianRupee, cohort: UsersRound, growth: Sprout }
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * "What's a fellowship?" above the fellowships listing: a line on what one is, the three things
 * every fellowship brings, and a link to internships for something shorter.
 */
export default function FellowshipIntro() {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 md:pb-14 lg:px-8">
      <motion.div
        variants={stagger}
        {...reveal}
        className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12"
      >
        <motion.div variants={fadeUp}>
          <h2 id={headingId} className="text-2xl sm:text-3xl">
            {copy.heading}
          </h2>
          <p className="mt-3 text-fg-muted">{copy.body}</p>
          <p className="mt-4 text-sm text-fg-muted">
            {copy.shorter}{' '}
            <ThreadLink
              to="/internships"
              className={`group inline-flex items-center gap-1.5 rounded-full font-semibold text-accent-ink ${FOCUS_RING}`}
            >
              {copy.internships}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
            </ThreadLink>
          </p>
        </motion.div>

        <StitchLine className="my-6 text-border lg:hidden" />

        <ul className="grid gap-5 sm:grid-cols-3 lg:self-center">
          {copy.points.map(({ id, title, body }) => {
            const Icon = ICONS[id]
            return (
              <motion.li key={id} variants={fadeUp} className="flex gap-3 sm:block">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent-ink">
                  <Icon className="size-5" />
                </span>
                <div className="sm:mt-3">
                  <h3 className="font-sans text-base font-semibold text-fg">{title}</h3>
                  <p className="mt-1 text-sm text-fg-muted">{body}</p>
                </div>
              </motion.li>
            )
          })}
        </ul>
      </motion.div>
    </section>
  )
}
