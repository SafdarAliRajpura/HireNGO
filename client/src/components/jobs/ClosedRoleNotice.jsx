import { ArrowDown, ArrowRight, CalendarX2 } from 'lucide-react'
import { useId } from 'react'
import { pages } from '../../data/pages.js'
import { formatDate } from '../../lib/jobFormat.js'
import ThreadLink from '../transitions/ThreadLink.jsx'

const copy = pages.jobDetail.closedNotice
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
const ACTION = `group mt-4 inline-flex items-center gap-2 rounded-full py-1 font-semibold text-accent-ink ${FOCUS_RING}`

/**
 * Above a closed role: that it has closed, how and when, and a way on. With similar open roles on
 * the page, a button takes the reader down to them (onSeeRelated); without, a link opens the
 * listing (browseTo). A listed role past its deadline, which the hourly job has not closed yet,
 * reads as closed at its deadline.
 */
export default function ClosedRoleNotice({ job, onSeeRelated, browseTo }) {
  const headingId = useId()
  const reason = copy.reasons[job.closedReason] ?? copy.reasons.deadline
  const when = formatDate(job.closedAt ?? job.deadline)

  return (
    <section
      aria-labelledby={headingId}
      className="relative flex max-w-4xl gap-4 overflow-hidden rounded-3xl border border-border bg-surface p-5 pl-6 shadow-soft sm:gap-5 sm:p-6 sm:pl-7"
    >
      {/* A cut thread: a madder stitch down the left edge. */}
      <span aria-hidden="true" className="absolute inset-y-5 left-0 border-l-2 border-dashed border-madder/70" />
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-madder/10 text-madder">
        <CalendarX2 className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 id={headingId} className="font-sans text-lg leading-snug font-semibold text-fg">
          {copy.heading}
        </h2>
        <p className="mt-1 text-fg-muted">
          {reason(job.organization.name)} {copy.when(when)}
          {onSeeRelated && ` ${copy.related}`}
        </p>
        {onSeeRelated ? (
          <button type="button" onClick={onSeeRelated} className={ACTION}>
            {copy.toRelated}
            <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5 motion-reduce:transition-none" />
          </button>
        ) : (
          <ThreadLink to={browseTo} className={ACTION}>
            {copy.browse}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
          </ThreadLink>
        )}
      </div>
    </section>
  )
}
