import { ChevronRight, CircleAlert, Copy, FileText, MailWarning, TimerOff } from 'lucide-react'
import { Link } from 'react-router'
import { adminVerifications } from '../../data/adminVerifications.js'
import { ngoHome } from '../../data/ngoHome.js'
import { isOverdue, whenLabel } from '../../lib/adminVerifications.js'
import OrgLogo from '../org/OrgLogo.jsx'
import StatusPill from './StatusPill.jsx'

const copy = adminVerifications.queue
const FLAG = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold'

/**
 * One NGO in a queue, as a card that opens its review: the logo and name, where it is based,
 * when it was sent or decided, and the automatic checks that need a look. A pending NGO that
 * has waited over two working days is marked.
 */
export default function QueueRow({ item, href, now }) {
  const pending = item.status === 'pending'
  const overdue = pending && isOverdue(item.submittedAt, now)
  const when = pending
    ? copy.sent(whenLabel(item.submittedAt, now))
    : item.reviewedAt
      ? copy.decided(whenLabel(item.reviewedAt, now))
      : null
  const flags = [
    item.checks.duplicates > 0 && { Icon: Copy, label: copy.flags.duplicates(item.checks.duplicates) },
    item.checks.emailDomain === 'mismatch' && { Icon: MailWarning, label: copy.flags.emailMismatch },
    item.checks.darpanId !== 'ok' && { Icon: CircleAlert, label: copy.flags.darpanId },
  ].filter(Boolean)

  return (
    <li>
      <Link
        to={href}
        className="group flex items-center gap-4 rounded-3xl border border-border bg-surface p-4 shadow-soft transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-accent/60 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-5"
      >
        <OrgLogo org={item} className="size-12" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold break-words text-fg">{item.name}</span>
            {!pending && <StatusPill status={item.status} />}
          </span>
          <span className="mt-0.5 block text-sm text-fg-muted">
            {item.city}, {item.state} · {ngoHome.organization.legalTypes[item.legalType] ?? item.legalType}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            {when && <span className="text-sm text-fg">{when}</span>}
            {overdue && (
              <span className={`${FLAG} bg-madder/10 text-madder`}>
                <TimerOff className="size-3.5" />
                {copy.overdue}
              </span>
            )}
            <span className={`${FLAG} bg-fg/5 text-fg-muted`}>
              <FileText className="size-3.5" />
              {copy.documents(item.documents)}
            </span>
            {flags.map(({ Icon, label }) => (
              <span key={label} className={`${FLAG} bg-accent/15 text-accent-ink`}>
                <Icon className="size-3.5" />
                {label}
              </span>
            ))}
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-fg-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
      </Link>
    </li>
  )
}
