import { invitePage } from '../../data/team.js'
import { formatDate } from '../../lib/jobFormat.js'
import RolePill from './RolePill.jsx'

const copy = invitePage.pending

/** The invite at a glance: the role and what it can do, the address it went to, and until when it works. */
export default function InviteDetails({ invite }) {
  return (
    <dl className="grid gap-4 text-sm">
      <div>
        <dt className="font-semibold text-fg">{copy.details.role}</dt>
        <dd className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-fg-muted">
          <RolePill role={invite.role} />
          <span>{copy.roles[invite.role]}</span>
        </dd>
      </div>
      <div>
        <dt className="font-semibold text-fg">{copy.details.email}</dt>
        <dd className="mt-1 break-all text-fg-muted">{invite.email}</dd>
      </div>
      <div>
        <dt className="font-semibold text-fg">{copy.details.expires}</dt>
        <dd className="mt-1 text-fg-muted">{formatDate(invite.expiresAt)}</dd>
      </div>
    </dl>
  )
}
