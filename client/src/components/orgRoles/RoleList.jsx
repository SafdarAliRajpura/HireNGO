import { CircleCheck } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { orgOpportunities } from '../../data/orgOpportunities.js'
import {
  actionKey,
  closeRole,
  deleteDraft,
  duplicateRole,
  editRolePath,
  pauseRole,
  resumeRole,
  roleActions,
  roleFailure,
  rolesSearch,
} from '../../lib/orgOpportunities.js'
import useSession from '../../session/useSession.js'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import JobsMessage from '../jobs/JobsMessage.jsx'
import RoleRow from './RoleRow.jsx'

const copy = orgOpportunities
// These ask before they happen; the others do not.
const CONFIRMED = ['close', 'delete']
const MOVES = { pause: pauseRole, resume: resumeRole }

/**
 * The roles on one page of a filter, and the changes a member makes to them. initial is the
 * API's page ({ items, counts, ... }). Each change returns the role as it is afterwards and the
 * organization's counts, which go up through onCounts. A changed role stays where it is, with
 * its new status, until the page reloads; a copy joins the top when this filter shows drafts.
 * After each change a line says what happened, and focus lands where it makes sense. arrived is
 * what the posting wizard just did ({ kind: 'published' or 'saved', id, title }), said once the
 * list shows; onArrivedShown then clears it.
 */
export default function RoleList({ org, initial, query, base, canChange, total, onCounts, arrived, onArrivedShown }) {
  const { refresh } = useSession()
  const baseId = useId()
  const summaryRef = useRef(null)
  const focusTarget = useRef(null)

  const [items, setItems] = useState(initial.items)
  const [confirming, setConfirming] = useState(null) // { id, kind }
  const [busy, setBusy] = useState(null) // { id, kind }
  const [failure, setFailure] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const [notice, setNotice] = useState(null) // { message, seeDrafts }
  // Deadlines are checked against when the page opened.
  const [now] = useState(() => Date.now())

  const headingId = `${baseId}-heading`
  const titleId = (id) => `${baseId}-${id}-title`
  const actionId = (id, key) => `${baseId}-${id}-${key}`

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  // Said once the list is in the page, so the status line is there to read it out. Focus goes to
  // the role, when it is on this page.
  useEffect(() => {
    if (!arrived) return undefined
    const timer = setTimeout(() => {
      focusTarget.current = `${baseId}-${arrived.id}-title`
      setNotice({ message: copy.done[arrived.kind](arrived.title) })
      onArrivedShown()
    }, 0)
    return () => clearTimeout(timer)
  }, [arrived, baseId, onArrivedShown])

  useEffect(() => {
    if (!focusTarget.current) return
    document.getElementById(focusTarget.current)?.focus()
    focusTarget.current = null
  }, [items, confirming, notice])

  function cancel() {
    if (confirming) focusTarget.current = actionId(confirming.id, actionKey(confirming.kind))
    setConfirming(null)
  }

  async function run(role, kind, reason) {
    if (busy) return
    setBusy({ id: role.id, kind })
    setFailure(null)
    setNotice(null)
    try {
      if (kind === 'delete') {
        const { counts } = await deleteDraft(org.id, role.id)
        setItems((list) => list.filter((item) => item.id !== role.id))
        onCounts(counts)
        focusTarget.current = headingId
        setNotice({ message: copy.done.delete(role.title) })
      } else if (kind === 'duplicate') {
        const { opportunity, counts } = await duplicateRole(org.id, role.id)
        onCounts(counts)
        const showsDrafts = ['all', 'draft'].includes(query.status) && query.page === 1
        if (showsDrafts) {
          setItems((list) => [opportunity, ...list])
          focusTarget.current = titleId(opportunity.id)
          setNotice({ message: copy.done.duplicate(role.title) })
        } else {
          setNotice({ message: copy.done.duplicateElsewhere(role.title), seeDrafts: true })
        }
      } else {
        const { opportunity, counts } = kind === 'close' ? await closeRole(org.id, role.id, reason) : await MOVES[kind](org.id, role.id)
        setItems((list) => list.map((item) => (item.id === role.id ? opportunity : item)))
        onCounts(counts)
        // After a pause or resume focus stays on the button, which now does the opposite;
        // otherwise (a close, or a role that can no longer resume) it goes to the title.
        const keepsToggle = roleActions(opportunity, { canChange, now }).some((next) => actionKey(next) === 'toggle')
        focusTarget.current = kind !== 'close' && keepsToggle ? actionId(role.id, 'toggle') : titleId(role.id)
        setNotice({ message: copy.done[kind](role.title) })
      }
      setConfirming(null)
    } catch (error) {
      if (error.status === 401) {
        refresh()
        return
      }
      setFailure(roleFailure(error))
      setAttempts((count) => count + 1)
    } finally {
      setBusy(null)
    }
  }

  function act(role, kind) {
    setFailure(null)
    if (CONFIRMED.includes(kind)) setConfirming({ id: role.id, kind })
    else run(role, kind)
  }

  return (
    <section aria-labelledby={headingId} className="mt-6">
      <h2 id={headingId} tabIndex={-1} className="font-sans text-sm font-semibold text-fg-muted focus:outline-none">
        {copy.listHeading(copy.filters[query.status], total)}
      </h2>
      {/* Always in the page, so each new line is announced; it takes no room while empty. */}
      <p
        role="status"
        className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-leaf ${notice ? 'mt-3' : ''}`}
      >
        {notice && (
          <>
            <span className="inline-flex items-start gap-2">
              <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {notice.message}
            </span>
            {notice.seeDrafts && (
              <Link
                to={`${base}${rolesSearch({ status: 'draft' })}`}
                className="rounded-sm text-accent-ink underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
              >
                {copy.done.seeDrafts}
              </Link>
            )}
          </>
        )}
      </p>
      <ErrorSummary ref={summaryRef} errors={failure ? [{ message: failure }] : []} title={copy.failedTitle} className="mt-3" />

      {items.length === 0 ? (
        <JobsMessage heading={copy.empty[query.status].heading} body={copy.empty[query.status].body} as="h3" />
      ) : (
        <ul className="mt-3 space-y-4">
          {items.map((role) => (
            <RoleRow
              key={role.id}
              role={role}
              actions={roleActions(role, { canChange, now })}
              confirming={confirming?.id === role.id ? confirming.kind : null}
              busy={busy?.id === role.id ? busy.kind : null}
              now={now}
              titleId={titleId(role.id)}
              actionId={(key) => actionId(role.id, key)}
              editHref={editRolePath(base, role.id)}
              onAction={(kind) => act(role, kind)}
              onConfirm={(reason) => run(role, confirming.kind, reason)}
              onCancel={cancel}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
