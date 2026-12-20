import { BadgeCheck, CircleAlert, Clock, ShieldQuestion } from 'lucide-react'
import { adminVerifications } from '../../data/adminVerifications.js'

const LOOKS = {
  unsubmitted: { Icon: ShieldQuestion, className: 'border-border text-fg-muted' },
  pending: { Icon: Clock, className: 'border-accent/60 bg-accent/10 text-accent-ink' },
  verified: { Icon: BadgeCheck, className: 'border-leaf/40 bg-leaf/10 text-leaf' },
  rejected: { Icon: CircleAlert, className: 'border-madder/40 bg-madder/10 text-madder' },
}

/** Where an NGO's verification stands, as a small pill with an icon. */
export default function StatusPill({ status, className = '' }) {
  const look = LOOKS[status] ?? LOOKS.unsubmitted
  const { Icon } = look
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${look.className} ${className}`}
    >
      <Icon className="size-3.5 shrink-0" />
      {adminVerifications.review.status[status] ?? adminVerifications.review.status.unsubmitted}
    </span>
  )
}
