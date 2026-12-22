import { Archive, CircleDot, Hourglass, Pause, PencilLine } from 'lucide-react'
import { orgOpportunities } from '../../data/orgOpportunities.js'

// A draft is a loose, dashed stitch: not yet woven in.
const LOOKS = {
  draft: { Icon: PencilLine, className: 'border-dashed border-fg-muted/60 text-fg-muted' },
  in_review: { Icon: Hourglass, className: 'border-accent/60 bg-accent/10 text-accent-ink' },
  open: { Icon: CircleDot, className: 'border-leaf/40 bg-leaf/10 text-leaf' },
  paused: { Icon: Pause, className: 'border-fg/25 bg-fg/5 text-fg' },
  closed: { Icon: Archive, className: 'border-border bg-fg/5 text-fg-muted' },
}

/** Where a role stands, as a small pill with an icon: draft, in review, open, paused or closed. */
export default function RoleStatusPill({ status, className = '' }) {
  const look = LOOKS[status] ?? LOOKS.draft
  const { Icon } = look
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${look.className} ${className}`}
    >
      <Icon className="size-3.5 shrink-0" />
      {orgOpportunities.role.status[status] ?? status}
    </span>
  )
}
