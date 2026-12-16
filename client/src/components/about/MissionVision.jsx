import { Eye, Target } from 'lucide-react'
import { motion } from 'motion/react'
import { pages } from '../../data/pages.js'
import { site } from '../../data/site.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import StitchBorder from '../thread/StitchBorder.jsx'
import TieThread from './TieThread.jsx'

const copy = pages.about.purpose
const CARDS = [
  { id: 'mission', title: copy.mission, body: site.about.mission, Icon: Target },
  { id: 'vision', title: copy.vision, body: site.about.vision, Icon: Eye },
]

/**
 * Mission and vision as two cards joined by one marigold thread that leaves the mission
 * card, crosses over itself and ties into the vision card, drawn as it scrolls into view.
 */
export default function MissionVision() {
  const reducedMotion = usePrefersReducedMotion()

  return (
    <section aria-label={copy.label} className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 md:pb-28 lg:px-8">
      <motion.div variants={stagger} {...reveal} className="relative grid gap-20 md:grid-cols-2 md:gap-24">
        {CARDS.map(({ id, title, body, Icon }) => (
          <motion.article
            key={id}
            variants={fadeUp}
            className="group relative rounded-3xl border border-border bg-surface p-8 shadow-soft transition-[translate,box-shadow] duration-300 ease-thread hover:-translate-y-1 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 lg:p-10"
          >
            <StitchBorder
              inset={6}
              radius={24}
              className="text-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
            />
            <span className="grid size-12 place-items-center rounded-2xl bg-accent/15 text-accent-ink">
              <Icon className="size-6" strokeWidth={1.75} />
            </span>
            <h2 className="mt-6 text-3xl md:text-[2.25rem]">{title}</h2>
            <p className="mt-3 text-fg-muted">{body}</p>
          </motion.article>
        ))}
        <TieThread vertical reducedMotion={reducedMotion} />
        <TieThread vertical={false} reducedMotion={reducedMotion} />
      </motion.div>
    </section>
  )
}
