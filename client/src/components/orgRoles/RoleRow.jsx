import { Archive, ArrowUpRight, Copy, Info, Pause, PenLine, Play, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { orgOpportunities } from '../../data/orgOpportunities.js'
import { causeOf, rolePath } from '../../lib/jobFormat.js'
import { actionKey, deadlinePassed, hasPublicPage, roleDateLine, roleMeta, roleNote } from '../../lib/orgOpportunities.js'
import Button from '../forms/Button.jsx'
import RoleConfirm from './RoleConfirm.jsx'
import RoleStatusPill from './RoleStatusPill.jsx'

const copy = orgOpportunities.role
const ICONS = { pause: Pause, resume: Play, close: Archive, duplicate: Copy, delete: Trash2 }
const ACTION_BUTTON = 'min-h-11 px-3 py-2 text-sm'
const LINK = `inline-flex min-h-11 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-fg-muted transition-colors duration-150 hover:text-fg focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none motion-reduce:transition-none`

/**
 * One role as a card: a thread in its cause's dye down the left edge, the title (focusable, so
 * focus can land here after a change), its status, cause, pay and place, the date that matters
 * for its status, a note when the status needs explaining, then what a member may do. Edit is a
 * link to the posting wizard (editHref). Closing and deleting ask first (RoleConfirm), in place
 * of the buttons. busy is the change running on this role, if any; actionId(key) gives each
 * button's id.
 */
export default function RoleRow({
  role,
  actions,
  confirming,
  busy,
  now,
  titleId,
  actionId,
  editHref,
  onAction,
  onConfirm,
  onCancel,
}) {
  const meta = roleMeta(role)
  const note = roleNote(role, now)
  const late = ['open', 'paused'].includes(role.status) && deadlinePassed(role, now)
  const publicPage = hasPublicPage(role)

  return (
    <li>
      <article
        aria-labelledby={titleId}
        className="relative overflow-hidden rounded-3xl border border-border bg-surface p-5 pl-7 shadow-soft sm:p-6 sm:pl-8"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-6 left-0 w-1 rounded-r-full"
          style={{ backgroundColor: causeOf(role.category).dye }}
        />
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <h3 id={titleId} tabIndex={-1} className="min-w-0 text-xl leading-snug break-words focus:outline-none">
            {role.title}
          </h3>
          <RoleStatusPill status={role.status} />
        </div>
        {meta && <p className="mt-1 text-sm text-fg-muted">{meta}</p>}
        <p className={`mt-2 text-sm font-semibold ${late ? 'text-madder' : 'text-fg'}`}>{roleDateLine(role, now)}</p>
        {note && (
          <p className="mt-2 flex max-w-2xl items-start gap-2 text-sm text-fg-muted">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {note}
          </p>
        )}

        {confirming ? (
          <RoleConfirm
            kind={confirming}
            title={role.title}
            busy={Boolean(busy)}
            onConfirm={onConfirm}
            onCancel={onCancel}
          />
        ) : (
          (actions.length > 0 || publicPage) && (
            <div role="group" aria-label={copy.actionsLabel(role.title)} className="mt-3 -ml-3 flex flex-wrap gap-1">
              {actions.map((kind) => {
                const key = actionKey(kind)
                if (kind === 'edit') {
                  return (
                    <Link key={key} id={actionId(key)} to={editHref} className={LINK}>
                      <PenLine aria-hidden="true" className="size-4 shrink-0" />
                      {copy.actions.edit}
                      <span className="sr-only">{copy.editFor(role.title)}</span>
                    </Link>
                  )
                }
                return (
                  <Button
                    key={key}
                    id={actionId(key)}
                    variant="quiet"
                    icon={ICONS[kind]}
                    loading={busy === kind}
                    loadingLabel={copy.working}
                    onClick={() => onAction(kind)}
                    className={ACTION_BUTTON}
                  >
                    {copy.actions[kind]}
                  </Button>
                )
              })}
              {publicPage && (
                <Link to={rolePath(role)} className={LINK}>
                  <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                  {copy.view}
                  <span className="sr-only">{copy.viewFor(role.title)}</span>
                </Link>
              )}
            </div>
          )
        )}
      </article>
    </li>
  )
}
