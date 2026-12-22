import { ArrowRight, BadgeCheck, Clock, MapPin } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { pages } from '../../data/pages.js'
import useLoaderDone from '../../hooks/useLoaderDone.js'
import { causeOf, formatCommitment, formatPlace } from '../../lib/jobFormat.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import ThreadLink from '../transitions/ThreadLink.jsx'
import ApplyPanel from './ApplyPanel.jsx'
import CauseTag from './CauseTag.jsx'
import DetailSection from './DetailSection.jsx'
import JobCard from './JobCard.jsx'
import NgoPanel from './NgoPanel.jsx'
import TypeBadge from './TypeBadge.jsx'

const copy = pages.jobDetail
const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * A role's page body: header, how to apply, the full description, the NGO and similar roles.
 * JobDetail keys it by slug, so its entrance plays again when another role opens.
 */
export default function JobView({ job, related, backLink }) {
  const loaderDone = useLoaderDone()
  const headingId = useId()
  const applyId = useId()
  const ngoId = useId()
  const relatedId = useId()
  const cause = causeOf(job.category)

  const facts = [
    { id: 'place', Icon: MapPin, text: formatPlace(job) },
    { id: 'commitment', Icon: Clock, text: formatCommitment(job) },
  ]

  return (
    <>
      <article aria-labelledby={headingId} className={`${WRAPPER} pt-10 pb-20 md:pt-14 md:pb-28`}>
        {backLink}

        <motion.header
          variants={stagger}
          initial="hidden"
          animate={loaderDone ? 'visible' : 'hidden'}
          className="mt-8 max-w-4xl"
        >
          <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2">
            <CauseTag category={job.category} />
            <TypeBadge type={job.type} />
          </motion.div>
          <motion.h1
            variants={fadeUp}
            id={headingId}
            className="mt-5 text-[clamp(2.25rem,5vw,4rem)] leading-[1.08] text-balance"
          >
            {job.title}
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-4 flex flex-wrap items-center gap-x-2 text-lg text-fg-muted">
            {copy.at} <span className="font-semibold text-fg">{job.organization.name}</span>
            {job.organization.verified && (
              <>
                <BadgeCheck className="size-5 text-leaf" />
                <span className="sr-only">({pages.jobCard.verified})</span>
              </>
            )}
          </motion.p>
          <motion.ul variants={fadeUp} className="mt-6 flex flex-wrap gap-2">
            {facts.map(({ id, Icon, text }) => (
              <li
                key={id}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-semibold text-fg"
              >
                <Icon className="size-4 text-fg-muted" />
                {text}
              </li>
            ))}
          </motion.ul>
        </motion.header>

        {/* Phones read apply, then the role, then the NGO. From lg the panels sit in a side column. */}
        <div className="mt-10 grid gap-8 md:mt-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-8">
          <div className="lg:col-start-2 lg:row-start-1">
            <ApplyPanel job={job} headingId={applyId} />
          </div>

          <div className="max-w-3xl space-y-12 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <DetailSection title={copy.sections.about} paragraphs={job.description} />
            <DetailSection title={copy.sections.responsibilities} items={job.responsibilities} />
            <DetailSection title={copy.sections.requirements} items={job.requirements} />
            <DetailSection title={copy.sections.skills} chips={job.skills} />
            <DetailSection title={copy.sections.benefits} items={job.benefits} />
          </div>

          <div className="lg:col-start-2 lg:row-start-2 lg:self-start">
            <NgoPanel ngo={job.organization} headingId={ngoId} />
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section aria-labelledby={relatedId} className="bg-band py-20 md:py-28">
          <div className={WRAPPER}>
            <motion.div
              variants={stagger}
              {...reveal}
              className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4"
            >
              <div>
                <motion.p
                  variants={fadeUp}
                  className="text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase"
                >
                  {copy.related.eyebrow}
                </motion.p>
                <motion.h2 variants={fadeUp} id={relatedId} className="mt-4 text-balance">
                  {copy.related.lead} <em>{cause.label}</em>
                </motion.h2>
              </div>
              <motion.div variants={fadeUp}>
                <ThreadLink
                  to={`/jobs?category=${cause.id}`}
                  className={`group inline-flex items-center gap-2 rounded-full py-1 font-semibold text-accent-ink ${FOCUS_RING}`}
                >
                  {copy.related.all(cause.label)}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                </ThreadLink>
              </motion.div>
            </motion.div>
            <motion.ul
              variants={stagger}
              {...reveal}
              className="mt-10 grid gap-6 sm:grid-cols-2 md:mt-12 lg:grid-cols-3"
            >
              {related.map((item) => (
                <motion.li key={item._id} variants={fadeUp}>
                  <JobCard job={item} />
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </section>
      )}
    </>
  )
}
