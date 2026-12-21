import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { team } from '../../data/team.js'
import {
  ORG_HOME_PATH,
  TEAM_MAX_MEMBERS,
  changeRole,
  memberActions,
  removeMember,
  teamFailure,
  transferOwnership,
} from '../../lib/team.js'
import useSession from '../../session/useSession.js'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import MemberRow from './MemberRow.jsx'

const copy = team.members
// These ask before they happen; a role change does not.
const CONFIRMED = ['remove', 'makeOwner', 'leave']

/**
 * The Members card: everyone on the team, with what the viewer may do to each (see
 * memberActions). initialTeam is { members, role } from the API; each change returns the team
 * as it is afterwards. A member who leaves goes back to the NGO home, which then has no
 * organization to show.
 */
export default function MemberList({ org, initialTeam }) {
  const { refresh } = useSession()
  const navigate = useNavigate()
  const baseId = useId()
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const focusHeading = useRef(false)
  const returnTo = useRef(null)

  const [current, setCurrent] = useState(initialTeam)
  const [confirming, setConfirming] = useState(null) // { userId, kind }
  const [busy, setBusy] = useState(null) // the userId whose change is running
  const [failure, setFailure] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const [announcement, setAnnouncement] = useState('')

  const actionId = (userId, kind) => `${baseId}-${userId}-${kind}`

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  useEffect(() => {
    if (focusHeading.current) {
      focusHeading.current = false
      headingRef.current?.focus()
    }
    if (returnTo.current) {
      document.getElementById(returnTo.current)?.focus()
      returnTo.current = null
    }
  }, [current, confirming])

  function cancel() {
    if (confirming) returnTo.current = actionId(confirming.userId, confirming.kind)
    setConfirming(null)
  }

  async function run(member, kind) {
    if (busy) return
    setBusy(member.userId)
    setFailure(null)
    const name = member.name || member.email
    try {
      if (kind === 'makeAdmin' || kind === 'makeRecruiter') {
        const role = kind === 'makeAdmin' ? 'admin' : 'recruiter'
        setCurrent(await changeRole(org.id, member.userId, role))
        setAnnouncement(copy.done.role(name, role))
      } else if (kind === 'makeOwner') {
        focusHeading.current = true
        setCurrent(await transferOwnership(org.id, member.userId))
        setAnnouncement(copy.done.owner(name))
      } else if (kind === 'remove') {
        focusHeading.current = true
        setCurrent(await removeMember(org.id, member.userId))
        setAnnouncement(copy.done.removed(name))
      } else if (kind === 'leave') {
        await removeMember(org.id, member.userId)
        navigate(ORG_HOME_PATH)
        return
      }
      setConfirming(null)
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

  function act(member, kind) {
    setFailure(null)
    if (CONFIRMED.includes(kind)) setConfirming({ userId: member.userId, kind })
    else run(member, kind)
  }

  return (
    <section aria-labelledby={`${baseId}-heading`} className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`${baseId}-heading`} ref={headingRef} tabIndex={-1} className="text-2xl leading-tight focus:outline-none">
          {copy.heading}
        </h2>
        <p className="text-sm text-fg-muted tabular-nums">{copy.count(current.members.length, TEAM_MAX_MEMBERS)}</p>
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
      <ul className="mt-6 divide-y divide-dashed divide-border">
        {current.members.map((member) => (
          <MemberRow
            key={member.userId}
            member={member}
            actions={memberActions(member, current.role)}
            confirming={confirming?.userId === member.userId ? confirming.kind : null}
            busy={busy === member.userId}
            orgName={org.name}
            actionId={(kind) => actionId(member.userId, kind)}
            onAction={(kind) => act(member, kind)}
            onConfirm={() => run(member, confirming.kind)}
            onCancel={cancel}
          />
        ))}
      </ul>
    </section>
  )
}
