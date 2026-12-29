import { useLenis } from 'lenis/react'
import { ArrowRight, BadgeCheck, CalendarClock, CalendarRange, Clock, GraduationCap, MapPin } from 'lucide-react'
import { motion } from 'motion/react'
import { useId, useRef } from 'react'
import { fellowshipDetail, fellowshipTerms } from '../../data/fellowships.js'
import { internshipDetail } from '../../data/internships.js'
import { pages } from '../../data/pages.js'
import useLoaderDone from '../../hooks/useLoaderDone.js'
import {
  causeOf,
  formatCohortStart,
  formatCommitment,
  formatCredit,
  formatDuration,
  formatMonths,
  formatPlace,
  isOpen,
  openToLabels,
} from '../../lib/jobFormat.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import SdgSection from '../sdg/SdgSection.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'
import ApplyPanel from './ApplyPanel.jsx'
import CauseTag from './CauseTag.jsx'
import ClosedRoleNotice from './ClosedRoleNotice.jsx'
import DetailSection from './DetailSection.jsx'
import JobCard from './JobCard.jsx'
import NgoPanel from './NgoPanel.jsx'
import TypeBadge from './TypeBadge.jsx'

const copy = pages.jobDetail
// With no similar roles, the cause has no open roles, so the closed notice opens the whole listing:
// the jobs listing, or on an internship's or fellowship's page, the internships or fellowships listing.
const LISTS = {
  job: { path: '/jobs', related: copy.related },
  internship: { path: '/internships', related: { ...copy.related, ...internshipDetail.related } },
  fellowship: { path: '/fellowships', related: { ...copy.related, ...fellowshipDetail.related } },
}
const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * A role's page body: header, how to apply, the full description, the NGO and similar roles.
 * A closed role gets a notice under its header that leads on to the similar roles. An internship
 * shows its length and academic credit with the other facts; a fellowship its length and cohort
 * start, and who can apply. kind is the listing the page belongs to ('job' under /jobs,
 * 'internship' under /internships, 'fellowship' under /fellowships), which the similar roles lead back to.
 * JobDetail keys it by slug, so its entrance plays again when another role opens.
 */
export default function JobView({ job, related, backLink, kind = 'job' }) {
  const loaderDone = useLoaderDone()
  const lenis = useLenis()
  const headingId = useId()
  const applyId = useId()
  const ngoId = useId()
  const relatedId = useId()
  const relatedRef = useRef(null)
  const relatedHeadingRef = useRef(null)
  const cause = causeOf(job.category)
  const list = LISTS[kind] ?? LISTS.job
  const causeRoles = `${list.path}?category=${cause.id}`

  // From the closed notice: down to the similar roles, and focus moves there with the reader.
  function seeRelated() {
    const section = relatedRef.current
    if (!section) return
    if (lenis) lenis.scrollTo(section)
    else section.scrollIntoView({ block: 'start' })
    relatedHeadingRef.current?.focus({ preventScroll: true })
  }

  const facts = [
    { id: 'place', Icon: MapPin, text: formatPlace(job) },
    { id: 'commitment', Icon: Clock, text: formatCommitment(job) },
  ]
  if (job.type === 'internship') {
    const duration = formatDuration(job.internship)
    const credit = formatCredit(job.internship)
    if (duration) facts.push({ id: 'duration', Icon: CalendarRange, text: duration })
    if (credit) facts.push({ id: 'credit', Icon: GraduationCap, text: credit })
  }
  if (job.type === 'fellowship') {
    const months = formatMonths(job.fellowship)
    const starts = formatCohortStart(job.fellowship)
    if (months) facts.push({ id: 'months', Icon: CalendarRange, text: months })
    if (starts) facts.push({ id: 'starts', Icon: CalendarClock, text: fellowshipTerms.startsOn(starts) })
  }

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

        {!isOpen(job) && (
          <motion.div variants={fadeUp} initial="hidden" animate={loaderDone ? 'visible' : 'hidden'} className="mt-8">
            <ClosedRoleNotice
              job={job}
              onSeeRelated={related.length > 0 ? seeRelated : null}
              browseTo={list.path}
            />
          </motion.div>
        )}

        {/* Phones read apply, then the role, then the NGO. From lg the panels sit in a side column. */}
        <div className="mt-10 grid gap-8 md:mt-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-8">
          <div className="lg:col-start-2 lg:row-start-1">
            <ApplyPanel job={job} headingId={applyId} />
          </div>

          <div className="max-w-3xl space-y-12 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <DetailSection title={copy.sections.about} paragraphs={job.description} />
            <DetailSection title={copy.sections.responsibilities} items={job.responsibilities} />
            <DetailSection title={copy.sections.requirements} items={job.requirements} />
            {job.type === 'fellowship' && <DetailSection title={fellowshipTerms.openTo} items={openToLabels(job.fellowship)} />}
            <DetailSection title={copy.sections.skills} chips={job.skills} />
            <SdgSection title={copy.sections.sdgs} ids={job.sdgs} />
            <DetailSection title={copy.sections.benefits} items={job.benefits} />
          </div>

          <div className="lg:col-start-2 lg:row-start-2 lg:self-start">
            <NgoPanel ngo={job.organization} headingId={ngoId} />
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section ref={relatedRef} aria-labelledby={relatedId} className="bg-band py-20 md:py-28">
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
                <motion.h2
                  ref={relatedHeadingRef}
                  variants={fadeUp}
                  id={relatedId}
                  tabIndex={-1}
                  className="mt-4 text-balance focus:outline-none"
                >
                  {list.related.lead} <em>{cause.label}</em>
                </motion.h2>
              </div>
              <motion.div variants={fadeUp}>
                <ThreadLink
                  to={causeRoles}
                  className={`group inline-flex items-center gap-2 rounded-full py-1 font-semibold text-accent-ink ${FOCUS_RING}`}
                >
                  {list.related.all(cause.label)}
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
