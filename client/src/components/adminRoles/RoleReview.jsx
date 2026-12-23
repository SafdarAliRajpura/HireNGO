import { ArrowLeft, TimerOff } from 'lucide-react'
import { motion } from 'motion/react'
import { useId, useState } from 'react'
import { Link } from 'react-router'
import { adminRoles } from '../../data/adminRoles.js'
import { isReviewOverdue, matchesByField } from '../../lib/adminRoles.js'
import { whenLabel } from '../../lib/adminVerifications.js'
import { causeOf } from '../../lib/jobFormat.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import RoleStatusPill from '../orgRoles/RoleStatusPill.jsx'
import MarkedText from './MarkedText.jsx'
import ReviewFlags from './ReviewFlags.jsx'
import RoleDecisionPanel from './RoleDecisionPanel.jsx'
import RoleReviewContent from './RoleReviewContent.jsx'
import RoleReviewHistory from './RoleReviewHistory.jsx'
import RoleReviewOrg from './RoleReviewOrg.jsx'

const copy = adminRoles.review
const CARD = 'rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8'
const HEADING = 'text-2xl leading-tight'

/**
 * One role's review at /admin/opportunities/:id (docs/MVP_SPEC.md, C4). What the checks found
 * comes first, then the role with the matched words marked, its organization and its history;
 * the decision panel sits beside them from 1280 px and after them below. A decision replaces the
 * view with the API's new one.
 */
export default function RoleReview({ initialReview, base }) {
  const [view, setView] = useState(initialReview)
  const baseId = useId()
  const { opportunity: role, review, organization } = view
  const flags = review?.flags ?? []
  const waiting = role.status === 'in_review'
  // Ages are measured from when the page opened.
  const [now] = useState(() => new Date())
  const when = waiting
    ? review?.flaggedAt && copy.held(whenLabel(review.flaggedAt, now))
    : review?.decision && copy.decided(copy.decisions[review.decision], whenLabel(review.decidedAt, now), review.decidedBy)
  const showsPublicPage = role.listed || (role.status === 'closed' && role.publishedAt && role.closedReason !== 'removed')

  const section = (id, title, children) => (
    <motion.section variants={fadeUp} aria-labelledby={`${baseId}-${id}`} className={CARD}>
      <h2 id={`${baseId}-${id}`} className={HEADING}>
        {title}
      </h2>
      <div className="mt-5 @container">{children}</div>
    </motion.section>
  )

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <Link
          to={base}
          className="inline-flex min-h-11 items-center gap-2 rounded-full text-sm font-semibold text-accent-ink hover:text-fg focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" />
          {copy.back}
        </Link>
      </motion.div>

      <motion.header variants={fadeUp} className="relative mt-4 pl-5">
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-0 w-1 rounded-full"
          style={{ backgroundColor: causeOf(role.category).dye }}
        />
        <h1 className="text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight break-words">
          <MarkedText text={role.title} matches={matchesByField(flags).get('title')} />
        </h1>
        {organization && <p className="mt-1 text-fg-muted">{copy.at(organization.name)}</p>}
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-fg-muted">
          <RoleStatusPill status={role.status} />
          {when && <span>{when}</span>}
          {waiting && isReviewOverdue(review?.flaggedAt, now) && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-madder/10 px-2.5 py-1 text-xs font-semibold text-madder">
              <TimerOff className="size-3.5" />
              {adminRoles.queue.overdue}
            </span>
          )}
        </p>
        {waiting && review?.from && <p className="mt-2 max-w-2xl text-sm text-fg">{copy.from[review.from]}</p>}
      </motion.header>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="min-w-0 space-y-6">
          {section('checks', copy.sections.checks, <ReviewFlags flags={flags} />)}
          {section('role', copy.sections.role, <RoleReviewContent role={role} flags={flags} showsPublicPage={showsPublicPage} />)}
          {organization &&
            section('organization', copy.sections.organization, <RoleReviewOrg organization={organization} author={view.author} />)}
          {section('history', copy.sections.history, <RoleReviewHistory history={view.history} />)}
        </div>

        <motion.aside variants={fadeUp} className="xl:sticky xl:top-24">
          <RoleDecisionPanel review={view} onDecided={setView} />
        </motion.aside>
      </div>
    </motion.div>
  )
}
