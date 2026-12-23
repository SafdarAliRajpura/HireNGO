import { adminRoles } from '../../data/adminRoles.js'
import { roleReviewReasons } from '../../data/roleReviewReasons.js'
import { formatDate } from '../../lib/jobFormat.js'

const copy = adminRoles.review.history
// The thread's knot takes the step's colour.
const KNOTS = { approve: 'bg-leaf', publish: 'bg-accent', reject: 'bg-madder', remove: 'bg-madder' }

/**
 * The role's life so far, newest first, on a thread: each step, when and by whom, the checks it
 * matched when it was held back, and a moderator's reason and note.
 */
export default function RoleReviewHistory({ history }) {
  if (history.length === 0) return <p className="text-sm text-fg-muted">{copy.none}</p>

  return (
    <ol className="relative space-y-6 border-l-2 border-dashed border-border pl-6">
      {history.map((entry) => {
        const held = entry.to === 'in_review'
        return (
          <li key={`${entry.action}-${entry.at}`} className="relative">
            <span
              aria-hidden="true"
              className={`absolute top-1.5 -left-[1.95rem] size-3 rounded-full ring-4 ring-surface ${held ? 'bg-madder' : (KNOTS[entry.action] ?? 'bg-fg-muted')}`}
            />
            <p className="text-sm font-semibold text-fg">
              {copy.actions[entry.action] ?? entry.action}
              {held && ` ${copy.toReview}`}
              <span className="font-normal text-fg-muted">
                {' · '}
                <time dateTime={entry.at}>{formatDate(entry.at)}</time>
                {entry.by && ` ${copy.by(entry.by)}`}
              </span>
            </p>
            {held && entry.rules.length > 0 && (
              <p className="mt-1 text-sm text-fg-muted">
                {copy.matched(entry.rules.map((rule) => adminRoles.rules[rule]?.label ?? rule).join(', '))}
              </p>
            )}
            {entry.reasonCode && (
              <p className="mt-1 text-sm text-fg">
                <span className="font-semibold">{copy.reason}:</span> {roleReviewReasons[entry.reasonCode] ?? roleReviewReasons.other}
              </p>
            )}
            {entry.note && (
              <blockquote className="mt-2 border-l-2 border-accent/60 pl-3 text-sm whitespace-pre-line text-fg-muted">
                {entry.note}
              </blockquote>
            )}
          </li>
        )
      })}
    </ol>
  )
}
