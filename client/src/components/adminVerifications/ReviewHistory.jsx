import { adminVerifications } from '../../data/adminVerifications.js'
import { badgeNames, decisionReasons } from '../../data/verificationDecisions.js'
import { listNames } from '../../lib/adminVerifications.js'
import { formatDate } from '../../lib/jobFormat.js'

const copy = adminVerifications.review.history
// The thread's knot takes the decision's colour.
const KNOTS = { approve: 'bg-leaf', reject: 'bg-madder', revoke: 'bg-madder' }

/**
 * The earlier decisions on this NGO, newest first, on a thread: what was decided, when and by
 * whom, with the badges given or the reason and note sent to the NGO.
 */
export default function ReviewHistory({ history }) {
  if (history.length === 0) return <p className="text-sm text-fg-muted">{copy.none}</p>

  return (
    <ol className="relative space-y-6 border-l-2 border-dashed border-border pl-6">
      {history.map((entry) => (
        <li key={`${entry.decision}-${entry.at}`} className="relative">
          <span
            aria-hidden="true"
            className={`absolute top-1.5 -left-[1.95rem] size-3 rounded-full ring-4 ring-surface ${KNOTS[entry.decision] ?? 'bg-fg-muted'}`}
          />
          <p className="text-sm font-semibold text-fg">
            {copy.decisions[entry.decision] ?? entry.decision}
            <span className="font-normal text-fg-muted">
              {' · '}
              <time dateTime={entry.at}>{formatDate(entry.at)}</time>
              {entry.by && ` ${copy.by(entry.by)}`}
            </span>
          </p>
          {entry.badges.length > 0 && (
            <p className="mt-1 text-sm text-fg-muted">{copy.badges(listNames(entry.badges, badgeNames))}</p>
          )}
          {entry.reason && (
            <p className="mt-1 text-sm text-fg">
              <span className="font-semibold">{copy.reason}:</span> {decisionReasons[entry.reason] ?? decisionReasons.other}
            </p>
          )}
          {entry.note && (
            <blockquote className="mt-2 border-l-2 border-accent/60 pl-3 text-sm whitespace-pre-line text-fg-muted">
              {entry.note}
            </blockquote>
          )}
        </li>
      ))}
    </ol>
  )
}
