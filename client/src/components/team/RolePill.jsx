import { Crown } from 'lucide-react'
import { roleNames } from '../../data/team.js'

const STYLES = {
  owner: 'bg-accent text-indigo',
  admin: 'border border-accent-ink/40 text-accent-ink',
  recruiter: 'bg-fg/5 text-fg-muted',
}

/** A member's role as a small pill: Owner (marigold, with a crown), Admin or Recruiter. */
export default function RolePill({ role, className = '' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${STYLES[role] ?? STYLES.recruiter} ${className}`}
    >
      {role === 'owner' && <Crown aria-hidden="true" className="size-3.5" />}
      {roleNames[role] ?? role}
    </span>
  )
}
