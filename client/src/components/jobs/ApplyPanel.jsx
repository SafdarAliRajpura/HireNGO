import { CalendarClock, CalendarDays, CalendarRange, CircleAlert, Clock, GraduationCap, Hourglass, Mail, Users } from 'lucide-react'
import { useId, useState } from 'react'
import { fellowshipTerms } from '../../data/fellowships.js'
import { internshipTerms } from '../../data/internships.js'
import { pages } from '../../data/pages.js'
import {
  creditAnswer,
  fellowshipStipendParts,
  formatCohortStart,
  formatDate,
  formatDeadline,
  formatDuration,
  formatMonths,
  isOpen,
  payParts,
  stipendParts,
} from '../../lib/jobFormat.js'
import StitchLine from '../thread/StitchLine.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'
import HowToApply from './HowToApply.jsx'
import SaveRoleButton from './SaveRoleButton.jsx'
import ShareRole from './ShareRole.jsx'

const copy = pages.jobDetail
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
// An internship or a fellowship has a stipend in place of pay. Without one, an internship is
// unpaid; a fellowship's stipend is only missing from a draft's preview.
const PAY_LABELS = { internship: internshipTerms.stipend, fellowship: fellowshipTerms.stipend }
const NO_PAY = { internship: internshipTerms.unpaidLong, fellowship: fellowshipTerms.notGiven }

/**
 * The apply card: pay (an internship's stipend, length and credit, or a fellowship's stipend,
 * length and cohort start), closing date and an "Apply now" button that opens "How to apply" below it:
 * the role's apply address and ways to write the email, until applying on HireNGO arrives. Once a
 * role closes, the button gives way to a notice. Then "Save role" for job seekers, and below, the
 * buttons to share the role; neither shows in the posting wizard's preview (preview), where the
 * role has no public page yet.
 */
export default function ApplyPanel({ job, headingId, preview = false }) {
  const open = isOpen(job)
  const internship = job.type === 'internship'
  const fellowship = job.type === 'fellowship'
  let pay = payParts(job.pay)
  if (internship) pay = stipendParts(job.internship)
  else if (fellowship) pay = fellowshipStipendParts(job.fellowship)
  const duration = internship ? (formatDuration(job.internship) ?? internshipTerms.lengthNotGiven) : null
  const credit = internship ? creditAnswer(job.internship) : null
  const deadline = formatDeadline(job)
  const howId = useId()
  const [showHow, setShowHow] = useState(false)

  return (
    <section
      aria-labelledby={headingId}
      className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-28 [mask-image:linear-gradient(to_bottom,black,transparent)]"
      >
        <WovenPattern color="var(--fg)" weftColor="var(--accent)" density={1.2} opacity={0.08} />
      </div>
      <h2 id={headingId} className="font-sans text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
        {copy.apply.heading}
      </h2>

      <p className="mt-4 text-sm text-fg-muted">{PAY_LABELS[job.type] ?? copy.apply.pay}</p>
      {pay ? (
        <p className="mt-1 text-fg">
          <span className="type-display block text-[1.625rem] leading-tight font-medium whitespace-nowrap">
            {pay.amount}
          </span>
          <span className="text-sm text-fg-muted">{pay.period}</span>
        </p>
      ) : (
        <p className="type-display mt-1 text-2xl leading-snug font-medium text-fg">
          {NO_PAY[job.type] ?? copy.apply.volunteer}
        </p>
      )}

      <dl className="mt-6 space-y-3 text-sm">
        {internship && (
          <>
            <div className="flex items-start gap-3">
              <dt className="flex items-center gap-2 text-fg-muted">
                <CalendarRange className="size-4 shrink-0" />
                {internshipTerms.duration}
              </dt>
              <dd className="ml-auto text-right font-semibold text-fg">{duration}</dd>
            </div>
            <div className="flex items-start gap-3">
              <dt className="flex items-center gap-2 text-fg-muted">
                <GraduationCap className="size-4 shrink-0" />
                {internshipTerms.credit}
              </dt>
              <dd className="ml-auto text-right font-semibold text-fg">{credit}</dd>
            </div>
          </>
        )}
        {fellowship && (
          <>
            <div className="flex items-start gap-3">
              <dt className="flex items-center gap-2 text-fg-muted">
                <CalendarRange className="size-4 shrink-0" />
                {fellowshipTerms.length}
              </dt>
              <dd className="ml-auto text-right font-semibold text-fg">
                {formatMonths(job.fellowship) ?? fellowshipTerms.notGiven}
              </dd>
            </div>
            <div className="flex items-start gap-3">
              <dt className="flex items-center gap-2 text-fg-muted">
                <CalendarClock className="size-4 shrink-0" />
                {fellowshipTerms.starts}
              </dt>
              <dd className="ml-auto text-right font-semibold text-fg">
                {formatCohortStart(job.fellowship) ?? fellowshipTerms.notGiven}
              </dd>
            </div>
          </>
        )}
        <div className="flex items-start gap-3">
          <dt className="flex items-center gap-2 text-fg-muted">
            <CalendarDays className="size-4 shrink-0" />
            {copy.apply.deadline}
          </dt>
          <dd className="ml-auto text-right font-semibold text-fg">{formatDate(job.deadline)}</dd>
        </div>
        <div className="flex items-start gap-3">
          <dt className="flex items-center gap-2 text-fg-muted">
            <Clock className="size-4 shrink-0" />
            {copy.apply.posted}
          </dt>
          <dd className="ml-auto text-right font-semibold text-fg">{formatDate(job.publishedAt)}</dd>
        </div>
        <div className="flex items-start gap-3">
          <dt className="flex items-center gap-2 text-fg-muted">
            <Users className="size-4 shrink-0" />
            {copy.apply.openings}
          </dt>
          <dd className="ml-auto text-right font-semibold text-fg">{job.openings}</dd>
        </div>
      </dl>

      <StitchLine className="mt-6 text-border" />

      {open ? (
        <>
          {deadline.soon && (
            <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-madder">
              <Hourglass className="size-4" />
              {deadline.text}
            </p>
          )}
          <button
            type="button"
            onClick={() => setShowHow((shown) => !shown)}
            aria-expanded={showHow}
            aria-controls={howId}
            className={`thread-shine mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-indigo ${FOCUS_RING}`}
          >
            <Mail className="size-4" />
            {copy.apply.action}
          </button>
          <div id={howId}>
            {showHow ? <HowToApply job={job} /> : <p className="mt-3 text-xs text-fg-muted">{copy.apply.note}</p>}
          </div>
        </>
      ) : (
        <p className="mt-5 flex items-start gap-2 text-sm font-semibold text-madder">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          {copy.apply.closed}
        </p>
      )}

      {!preview && <SaveRoleButton role={job} variant="full" className="mt-3" />}

      {!preview && (
        <>
          <StitchLine className="mt-6 text-border" />
          <div className="mt-5">
            <ShareRole job={job} />
          </div>
        </>
      )}
    </section>
  )
}
