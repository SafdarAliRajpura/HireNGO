import {
  BadgeCheck,
  CalendarClock,
  CalendarRange,
  Clock,
  GraduationCap,
  HandHeart,
  Hourglass,
  IndianRupee,
  MapPin,
} from 'lucide-react'
import { fellowshipTerms } from '../../data/fellowships.js'
import { internshipTerms } from '../../data/internships.js'
import { pages } from '../../data/pages.js'
import {
  causeOf,
  formatCohortStart,
  formatCommitment,
  formatCredit,
  formatDeadline,
  formatDuration,
  formatFellowshipStipend,
  formatMonths,
  formatPay,
  formatPlace,
  formatPosted,
  formatStipend,
  rolePath,
} from '../../lib/jobFormat.js'
import SdgBadges from '../sdg/SdgBadges.jsx'
import StitchBorder from '../thread/StitchBorder.jsx'
import StitchLine from '../thread/StitchLine.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'
import CauseTag from './CauseTag.jsx'
import SaveRoleButton from './SaveRoleButton.jsx'
import TypeBadge from './TypeBadge.jsx'

const card = pages.jobCard

/** "₹8,000 a month stipend", or "Unpaid internship". */
function stipendLine(terms) {
  const stipend = terms?.paid ? formatStipend(terms) : null
  return stipend ? internshipTerms.stipendLine(stipend) : internshipTerms.unpaidLong
}

/**
 * What the card says of the role's pay and terms: { pay, paid, duration, credit, starts }. An
 * internship has its stipend, length and credit; a fellowship its stipend, length and cohort start.
 */
function cardTerms(job) {
  if (job.type === 'internship') {
    return {
      pay: stipendLine(job.internship),
      paid: Boolean(job.internship?.paid),
      duration: formatDuration(job.internship),
      credit: formatCredit(job.internship),
    }
  }
  if (job.type === 'fellowship') {
    const stipend = formatFellowshipStipend(job.fellowship)
    const starts = formatCohortStart(job.fellowship)
    return {
      pay: stipend ? fellowshipTerms.stipendLine(stipend) : fellowshipTerms.notGiven,
      paid: true,
      duration: formatMonths(job.fellowship),
      starts: starts ? fellowshipTerms.startsOn(starts) : null,
    }
  }
  return { pay: formatPay(job.pay) ?? card.volunteer, paid: Boolean(job.pay) }
}

/**
 * One opportunity in a grid. The whole card links to the role (the title's link stretches
 * over it). A thread in the cause's dye runs along the top edge and pulls taut on hover,
 * while the card lifts 4px and a marigold stitch appears. `from` is the listing's query
 * string, so the role's back link returns to the same results. The bookmark beside the type saves
 * the role for job seekers and sits above the link. An internship shows its stipend, length and
 * academic credit, and links to its page under /internships; a fellowship shows its stipend,
 * length and cohort start, and links to its page under /fellowships.
 */
export default function JobCard({ job, from = '' }) {
  const cause = causeOf(job.category)
  const deadline = formatDeadline(job)
  const { pay, paid, duration, credit, starts } = cardTerms(job)

  return (
    <article className="group relative flex h-full flex-col rounded-3xl border border-border bg-surface p-6 shadow-soft transition-[translate,box-shadow] duration-300 ease-thread hover:-translate-y-1 hover:shadow-lift has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent-ink has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-bg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <span
        aria-hidden="true"
        className="absolute inset-x-6 top-0 h-[3px] origin-left scale-x-[0.3] rounded-b-full transition-[scale] duration-500 ease-thread group-hover:scale-x-100 motion-reduce:transition-none"
        style={{ backgroundColor: cause.dye }}
      />
      <StitchBorder
        inset={6}
        radius={24}
        className="text-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
      />

      <div className="flex items-center justify-between gap-3">
        <CauseTag category={job.category} className="min-w-0" />
        <div className="flex shrink-0 items-center gap-2">
          <TypeBadge type={job.type} />
          <SaveRoleButton role={job} />
        </div>
      </div>

      <h3 className="mt-4 text-xl text-balance sm:text-[1.375rem]">
        <ThreadLink
          to={rolePath(job)}
          state={{ from }}
          className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none"
        >
          {job.title}
        </ThreadLink>
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-fg-muted">
        {job.organization?.name}
        {job.organization?.verified && (
          <>
            <BadgeCheck className="size-4 shrink-0 text-leaf" />
            <span className="sr-only">({card.verified})</span>
          </>
        )}
      </p>

      <p className="mt-3 line-clamp-3 text-sm text-fg-muted">{job.summary}</p>

      <ul className="mt-5 space-y-2 text-sm text-fg">
        <li className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 size-4 shrink-0 text-fg-muted" />
          {formatPlace(job)}
        </li>
        <li className="flex items-start gap-2.5">
          <Clock className="mt-0.5 size-4 shrink-0 text-fg-muted" />
          {formatCommitment(job)}
        </li>
        {duration && (
          <li className="flex items-start gap-2.5">
            <CalendarRange className="mt-0.5 size-4 shrink-0 text-fg-muted" />
            {duration}
          </li>
        )}
        {starts && (
          <li className="flex items-start gap-2.5">
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-fg-muted" />
            {starts}
          </li>
        )}
        <li className="flex items-start gap-2.5">
          {paid ? (
            <IndianRupee className="mt-0.5 size-4 shrink-0 text-fg-muted" />
          ) : (
            <HandHeart className="mt-0.5 size-4 shrink-0 text-fg-muted" />
          )}
          {pay}
        </li>
        {credit && (
          <li className="flex items-start gap-2.5">
            <GraduationCap className="mt-0.5 size-4 shrink-0 text-fg-muted" />
            {credit}
          </li>
        )}
      </ul>
      <SdgBadges ids={job.sdgs} className="mt-4" />

      <div className="mt-auto pt-6">
        <StitchLine className="text-border" />
        <p className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-fg-muted">
          <span>{formatPosted(job.publishedAt)}</span>
          <span
            className={`inline-flex items-center gap-1.5 ${deadline.soon ? 'font-semibold text-madder' : ''}`}
          >
            {deadline.soon && <Hourglass className="size-3.5" />}
            {deadline.text}
          </span>
        </p>
      </div>
    </article>
  )
}
