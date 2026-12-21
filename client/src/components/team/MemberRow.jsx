import { Crown, LogOut, ShieldCheck, UserMinus, UserRound } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { team } from '../../data/team.js'
import { formatDate } from '../../lib/jobFormat.js'
import Avatar from '../app/Avatar.jsx'
import Button from '../forms/Button.jsx'
import RolePill from './RolePill.jsx'

const copy = team.members
const ICONS = { makeAdmin: ShieldCheck, makeRecruiter: UserRound, makeOwner: Crown, remove: UserMinus, leave: LogOut }
// The two role changes share one button, so focus stays on it when its label flips.
const KEYS = { makeAdmin: 'role', makeRecruiter: 'role' }
const ACTION_BUTTON = 'min-h-11 px-3 py-2 text-sm'

/**
 * One member of the team: avatar, name (with "You" on the viewer's own row), email, when they
 * joined and their role, then what the viewer may do to them. Removing, leaving and handing
 * over ownership ask first: the row shows the question in place of the buttons, and focus moves
 * to it. actionId(kind) gives each button's id, so focus can return to it after Cancel.
 */
export default function MemberRow({ member, actions, confirming, busy, orgName, actionId, onAction, onConfirm, onCancel }) {
  const questionRef = useRef(null)
  const name = member.name || member.email

  useEffect(() => {
    if (confirming) questionRef.current?.focus()
  }, [confirming])

  const question = confirming && {
    remove: { ...copy.confirm.remove, question: copy.confirm.remove.question(name) },
    makeOwner: { ...copy.confirm.owner, question: copy.confirm.owner.question(name) },
    leave: { ...copy.confirm.leave, question: copy.confirm.leave.question(orgName) },
  }[confirming]

  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <div className="flex items-start gap-4">
        <Avatar user={{ name }} className="size-11 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-fg">
              <span className="break-words">{name}</span>
              {member.you && <span className="rounded-full bg-fg/5 px-2 py-0.5 text-xs text-fg-muted">{copy.you}</span>}
            </p>
            <RolePill role={member.role} />
          </div>
          <p className="mt-0.5 text-sm break-all text-fg-muted">{member.email}</p>
          <p className="mt-1 text-xs text-fg-muted">{copy.joined(formatDate(member.joinedAt))}</p>
          {member.you && member.role === 'owner' && <p className="mt-2 text-xs text-fg-muted">{copy.ownerNote}</p>}

          {question ? (
            <div className="mt-4 rounded-2xl border border-dashed border-border bg-bg/60 p-4">
              <p ref={questionRef} tabIndex={-1} className="font-semibold text-fg focus:outline-none">
                {question.question}
              </p>
              <p className="mt-1 text-sm text-fg-muted">{question.detail}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button loading={busy} loadingLabel={copy.working} onClick={onConfirm} className={ACTION_BUTTON}>
                  {question.action}
                </Button>
                <Button variant="quiet" onClick={onCancel} className={ACTION_BUTTON}>
                  {copy.cancel}
                </Button>
              </div>
            </div>
          ) : (
            actions.length > 0 && (
              <div role="group" aria-label={copy.actionsLabel(name)} className="mt-3 -ml-3 flex flex-wrap gap-1">
                {actions.map((kind) => (
                  <Button
                    key={KEYS[kind] ?? kind}
                    id={actionId(kind)}
                    variant="quiet"
                    icon={ICONS[kind]}
                    loading={busy && KEYS[kind] === 'role'}
                    loadingLabel={copy.working}
                    onClick={() => onAction(kind)}
                    className={ACTION_BUTTON}
                  >
                    {copy[kind]}
                  </Button>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </li>
  )
}
