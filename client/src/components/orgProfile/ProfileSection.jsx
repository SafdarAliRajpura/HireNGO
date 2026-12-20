import { PenLine } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useId, useRef } from 'react'
import { orgProfile } from '../../data/orgProfile.js'
import { fadeUp } from '../../lib/motion.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'

const actions = orgProfile.actions

/**
 * One card of the profile editor: its title and, for owners and admins, an Edit button. Closed,
 * it shows `summary`; open, a form with the section's fields (children), Save and Cancel.
 * Opening moves focus to the first field (or button), and closing moves it back to Edit. Each failed save
 * (failedAttempts goes up) focuses the error summary, which links to each field: errors is
 * keyed as the server keys fields, idFor gives each field's id, and message is a problem with no
 * field of its own. id goes on the card, so a link or a button can bring it into view.
 */
export default function ProfileSection({
  id,
  title,
  canEdit,
  editing,
  busy,
  errors,
  message,
  failedAttempts,
  idFor,
  onEdit,
  onCancel,
  onSubmit,
  summary,
  children,
}) {
  const headingId = useId()
  const headerRef = useRef(null)
  const formRef = useRef(null)
  const summaryRef = useRef(null)
  const wasEditing = useRef(editing)

  useEffect(() => {
    if (editing && !wasEditing.current) {
      // The first field, or the first button when there is none yet (an empty impact list).
      const form = formRef.current
      ;(form?.querySelector('input:not([type="hidden"]), select, textarea') ?? form?.querySelector('button'))?.focus()
    } else if (!editing && wasEditing.current) {
      headerRef.current?.querySelector('button')?.focus()
    }
    wasEditing.current = editing
  }, [editing])

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  const summaryErrors = [
    ...Object.entries(errors).map(([key, text]) => ({ id: idFor(key), message: text })),
    ...(message ? [{ message }] : []),
  ]

  return (
    <motion.section
      id={id}
      variants={fadeUp}
      aria-labelledby={headingId}
      className={`scroll-mt-24 rounded-3xl border bg-surface p-6 shadow-soft transition-colors duration-200 motion-reduce:transition-none sm:p-8 ${editing ? 'border-accent' : 'border-border'}`}
    >
      <div ref={headerRef} className="flex items-center justify-between gap-4">
        <h2 id={headingId} className="text-xl leading-snug">
          {title}
        </h2>
        {canEdit && !editing && (
          <Button variant="secondary" icon={PenLine} onClick={onEdit} className="min-h-10 shrink-0 px-4 py-2 text-sm">
            {actions.edit}
            <span className="sr-only"> {title}</span>
          </Button>
        )}
      </div>

      {editing ? (
        <form ref={formRef} noValidate onSubmit={onSubmit} aria-labelledby={headingId} className="mt-6 space-y-6">
          <ErrorSummary ref={summaryRef} errors={summaryErrors} />
          {children}
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
            <Button type="submit" loading={busy} loadingLabel={actions.saving}>
              {actions.save}
              <span className="sr-only"> {title}</span>
            </Button>
            <Button variant="quiet" onClick={onCancel} disabled={busy}>
              {actions.cancel}
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-5">{summary}</div>
      )}
    </motion.section>
  )
}
