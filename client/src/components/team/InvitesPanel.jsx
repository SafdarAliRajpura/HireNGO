import { useState } from 'react'
import { team } from '../../data/team.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import { invitesApi } from '../../lib/team.js'
import Button from '../forms/Button.jsx'
import Knot from '../thread/Knot.jsx'
import InviteForm from './InviteForm.jsx'
import InviteList from './InviteList.jsx'

/**
 * For the team's owner and admins: the invite form and the invites waiting. It loads the open
 * invites; a new invite, a resend or a withdrawal replaces the list with the server's.
 */
export default function InvitesPanel({ org }) {
  const { status, data, retry } = useAccountApi(invitesApi(org.id))
  // The list after a change here, over the one loaded.
  const [changed, setChanged] = useState(null)
  const invites = changed ?? data?.invites ?? []

  return (
    <div className="grid gap-6">
      <InviteForm org={org} onSent={setChanged} />
      {status === 'loading' && !changed && (
        <p className="flex items-center gap-3 px-2 text-sm text-fg-muted">
          <Knot size="sm" />
          {team.invites.loading}
        </p>
      )}
      {status === 'error' && !changed && (
        <div role="alert" className="rounded-3xl border border-border bg-surface p-6 shadow-soft">
          <p className="text-sm text-fg-muted">{team.invites.loadFailed}</p>
          <Button variant="secondary" onClick={retry} className="mt-4">
            {team.invites.retry}
          </Button>
        </div>
      )}
      {(status === 'success' || changed) && <InviteList org={org} invites={invites} onChange={setChanged} />}
    </div>
  )
}
