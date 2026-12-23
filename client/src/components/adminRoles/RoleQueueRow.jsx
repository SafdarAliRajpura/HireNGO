import { ChevronRight, PenLine, TimerOff, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { adminRoles } from '../../data/adminRoles.js'
import { isReviewOverdue } from '../../lib/adminRoles.js'
import { whenLabel } from '../../lib/adminVerifications.js'
import { causeOf } from '../../lib/jobFormat.js'
import RoleStatusPill from '../orgRoles/RoleStatusPill.jsx'

const copy = adminRoles.queue
const FLAG = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold'

/**
 * One role in a review queue, as a card that opens its review: the title and NGO, when it was held
 * back or decided, and the checks it matched. A waiting role held back from an edit to a live role
 * says so, and one that has waited over a working day is marked. The cause's dye runs down the edge.
 */
export default function RoleQueueRow({ item, href, now }) {
  const waiting = item.status === 'in_review'
  const when = waiting
    ? item.flaggedAt && copy.held(whenLabel(item.flaggedAt, now))
    : item.decidedAt && copy.decided(whenLabel(item.decidedAt, now))
  const overdue = waiting && isReviewOverdue(item.flaggedAt, now)

  return (
    <li>
      <Link
        to={href}
        className="group relative flex items-center gap-4 overflow-hidden rounded-3xl border border-border bg-surface p-4 pl-6 shadow-soft transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-accent/60 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-5 sm:pl-7"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-5 left-0 w-1 rounded-r-full"
          style={{ backgroundColor: causeOf(item.category).dye }}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold break-words text-fg">{item.title}</span>
            {!waiting && <RoleStatusPill status={item.status} />}
          </span>
          <span className="mt-0.5 block text-sm break-words text-fg-muted">{copy.by(item.organization.name)}</span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            {when && <span className="text-sm text-fg">{when}</span>}
            {overdue && (
              <span className={`${FLAG} bg-madder/10 text-madder`}>
                <TimerOff className="size-3.5" />
                {copy.overdue}
              </span>
            )}
            {item.from && item.from !== 'draft' && (
              <span className={`${FLAG} bg-fg/5 text-fg-muted`}>
                <PenLine className="size-3.5" />
                {copy.liveEdit}
              </span>
            )}
            {item.rules.map((rule) => (
              <span key={rule} className={`${FLAG} bg-accent/15 text-accent-ink`}>
                <TriangleAlert className="size-3.5" />
                {adminRoles.rules[rule]?.label ?? rule}
              </span>
            ))}
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-fg-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
      </Link>
    </li>
  )
}
