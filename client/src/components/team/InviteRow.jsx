import { Clock, RotateCw, X } from 'lucide-react'
import { team } from '../../data/team.js'
import { formatDate } from '../../lib/jobFormat.js'
import Button from '../forms/Button.jsx'
import RolePill from './RolePill.jsx'

const copy = team.invites
const ACTION_BUTTON = 'min-h-11 px-3 py-2 text-sm'

/**
 * One open invite: the address, the role, until when it works (or when it expired) and who sent
 * it, with "Send again" and "Withdraw". busy names the action running, if any.
 */
export default function InviteRow({ invite, busy, onResend, onWithdraw }) {
  const expired = invite.status === 'expired'
  const when = expired ? copy.expired(formatDate(invite.expiresAt)) : copy.pending(formatDate(invite.expiresAt))

  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <p className="min-w-0 font-semibold break-all text-fg">{invite.email}</p>
        <RolePill role={invite.role} />
      </div>
      <p className={`mt-1 flex items-start gap-1.5 text-sm ${expired ? 'text-madder' : 'text-fg-muted'}`}>
        <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          {when}
          {invite.invitedBy && `, ${copy.sentBy(invite.invitedBy)}`}
        </span>
      </p>
      <div role="group" aria-label={copy.actionsLabel(invite.email)} className="mt-3 -ml-3 flex flex-wrap gap-1">
        <Button
          variant="quiet"
          icon={RotateCw}
          loading={busy === 'resend'}
          loadingLabel={copy.working}
          onClick={onResend}
          className={ACTION_BUTTON}
        >
          {copy.resend}
        </Button>
        <Button
          variant="quiet"
          icon={X}
          loading={busy === 'withdraw'}
          loadingLabel={copy.working}
          onClick={onWithdraw}
          className={ACTION_BUTTON}
        >
          {copy.withdraw}
        </Button>
      </div>
    </li>
  )
}
