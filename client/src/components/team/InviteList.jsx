import { useEffect, useId, useRef, useState } from 'react'
import { team } from '../../data/team.js'
import { TEAM_MAX_PENDING_INVITES, resendInvite, teamFailure, withdrawInvite } from '../../lib/team.js'
import useSession from '../../session/useSession.js'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import InviteRow from './InviteRow.jsx'

const copy = team.invites

/**
 * "Invites waiting": the invites still open, newest first, each with "Send again" and
 * "Withdraw". invites comes from the panel, and onChange(invites) hands back the list after each
 * change. A withdrawn invite leaves the list, so focus moves to the heading.
 */
export default function InviteList({ org, invites, onChange }) {
  const { refresh } = useSession()
  const baseId = useId()
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const focusHeading = useRef(false)

  const [busy, setBusy] = useState(null) // { id, action }
  const [failure, setFailure] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const [announcement, setAnnouncement] = useState('')

  const pending = invites.filter((invite) => invite.status === 'pending').length

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  useEffect(() => {
    if (focusHeading.current) {
      focusHeading.current = false
      headingRef.current?.focus()
    }
  }, [invites])

  async function run(invite, action) {
    if (busy) return
    setBusy({ id: invite.id, action })
    setFailure(null)
    try {
      if (action === 'resend') {
        onChange(await resendInvite(org.id, invite.id))
        setAnnouncement(copy.resent(invite.email))
      } else {
        focusHeading.current = true
        onChange(await withdrawInvite(org.id, invite.id))
        setAnnouncement(copy.withdrawn(invite.email))
      }
    } catch (error) {
      focusHeading.current = false
      if (error.status === 401) {
        refresh()
        return
      }
      setFailure(teamFailure(error).message)
      setAttempts((count) => count + 1)
    } finally {
      setBusy(null)
    }
  }

  return (
    <section aria-labelledby={`${baseId}-heading`} className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`${baseId}-heading`} ref={headingRef} tabIndex={-1} className="text-2xl leading-tight focus:outline-none">
          {copy.heading}
        </h2>
        {invites.length > 0 && (
          <p className="text-sm text-fg-muted tabular-nums">{team.members.count(pending, TEAM_MAX_PENDING_INVITES)}</p>
        )}
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <ErrorSummary
        ref={summaryRef}
        errors={failure ? [{ message: failure }] : []}
        title={team.failedTitle}
        className="mt-6"
      />
      {invites.length === 0 ? (
        <p className="mt-4 text-sm text-fg-muted">{copy.empty}</p>
      ) : (
        <ul className="mt-6 divide-y divide-dashed divide-border">
          {invites.map((invite) => (
            <InviteRow
              key={invite.id}
              invite={invite}
              busy={busy?.id === invite.id ? busy.action : null}
              onResend={() => run(invite, 'resend')}
              onWithdraw={() => run(invite, 'withdraw')}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
