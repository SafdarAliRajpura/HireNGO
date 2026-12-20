import { ArrowLeft, TimerOff } from 'lucide-react'
import { motion } from 'motion/react'
import { useId, useState } from 'react'
import { Link } from 'react-router'
import { adminVerifications } from '../../data/adminVerifications.js'
import { ngoOnboarding } from '../../data/ngoOnboarding.js'
import { isOverdue, whenLabel } from '../../lib/adminVerifications.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import DocumentList from '../ngoOnboarding/DocumentList.jsx'
import OrgLogo from '../org/OrgLogo.jsx'
import DecisionPanel from './DecisionPanel.jsx'
import DetailRow from './DetailRow.jsx'
import ReviewChecks from './ReviewChecks.jsx'
import ReviewDetails from './ReviewDetails.jsx'
import ReviewHistory from './ReviewHistory.jsx'
import StatusPill from './StatusPill.jsx'

const copy = adminVerifications.review
const documentsCopy = ngoOnboarding.steps[1].documents
const CARD = 'rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8'
const HEADING = 'text-2xl leading-tight'

/**
 * One NGO's review at /admin/verifications/:id (docs/MVP_SPEC.md, C3). The registration details
 * and documents come first, then the automatic checks, what the NGO says about itself and the
 * earlier decisions; the decision panel sits beside them from 1280 px and after them below. A decision replaces the view with the API's new one.
 */
export default function VerificationReview({ initialReview, base }) {
  const [review, setReview] = useState(initialReview)
  const baseId = useId()
  const { organization, verification } = review
  const pending = verification.status === 'pending'
  // Ages are measured from when the page opened.
  const [now] = useState(() => new Date())
  const when = pending
    ? verification.submittedAt && copy.sent(whenLabel(verification.submittedAt, now))
    : verification.reviewedAt && copy.decided(whenLabel(verification.reviewedAt, now), verification.reviewedBy)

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

      <motion.header variants={fadeUp} className="mt-4 flex items-start gap-4">
        <OrgLogo org={organization} className="size-14 sm:size-16" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight break-words">{organization.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-fg-muted">
            <StatusPill status={verification.status} />
            {when && <span>{when}</span>}
            {pending && isOverdue(verification.submittedAt, now) && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-madder/10 px-2.5 py-1 text-xs font-semibold text-madder">
                <TimerOff className="size-3.5" />
                {adminVerifications.queue.overdue}
              </span>
            )}
          </p>
          {organization.status !== 'active' && <p className="mt-2 text-sm font-semibold text-madder">{copy.suspended}</p>}
        </div>
      </motion.header>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="min-w-0 space-y-6">
          {section(
            'registration',
            copy.sections.registration,
            <>
              <dl className="grid gap-6 @md:grid-cols-2">
                <DetailRow label={copy.fields.darpanId}>
                  <span className="font-mono tracking-wide break-all">{verification.darpanId || copy.fields.notGiven}</span>
                </DetailRow>
                <DetailRow label={copy.fields.registrationNumber}>
                  <span className="break-words">{verification.registrationNumber || copy.fields.notGiven}</span>
                </DetailRow>
              </dl>
              <h3 className="mt-8 text-sm font-semibold text-fg">{copy.sections.documents}</h3>
              <DocumentList copy={documentsCopy} documents={verification.documents} className="mt-3" />
            </>,
          )}
          {section('checks', copy.sections.checks, <ReviewChecks checks={review.checks} reviewHref={(id) => `${base}/${id}`} />)}
          {section('organization', copy.sections.organization, <ReviewDetails organization={organization} owner={review.owner} />)}
          {section('history', copy.sections.history, <ReviewHistory history={review.history} />)}
        </div>

        <motion.aside variants={fadeUp} className="xl:sticky xl:top-24">
          <DecisionPanel review={review} onDecided={setReview} />
        </motion.aside>
      </div>
    </motion.div>
  )
}
