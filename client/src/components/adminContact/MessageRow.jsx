import { Check, ChevronDown, Mail, ShieldExclamationPoint, TimerOff, Undo2 } from 'lucide-react'
import { useId, useState } from 'react'
import { adminContact } from '../../data/adminContact.js'
import { isLongMessage, replyHref } from '../../lib/adminContact.js'
import { isOverdue, whenLabel } from '../../lib/adminVerifications.js'
import StitchBorder from '../thread/StitchBorder.jsx'

const copy = adminContact.row
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
const CHIP = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold'
const PILL = `group relative inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors motion-reduce:transition-none ${FOCUS_RING}`

/**
 * One Contact us message in the staff inbox: who sent it and when, its topic and reference, and
 * the message itself (a long one starts folded). A new message that has waited over two working
 * days is marked, and a safety concern stands out in madder. Reply by email opens the staff
 * member's mail app with the reference in the subject; the other button moves the message to the
 * other queue. A thread runs down the edge: marigold while new, leaf once handled.
 */
export default function MessageRow({ item, now, saving, problem, onMove, buttonRef }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const handled = item.status === 'handled'
  const long = isLongMessage(item.message)
  const safety = item.topic === 'safety'
  const overdue = !handled && isOverdue(item.createdAt, now)
  const about = <span className="sr-only">{` ${copy.about(item.name)}`}</span>

  return (
    <article
      aria-labelledby={`${id}-from`}
      aria-busy={saving || undefined}
      className="relative overflow-hidden rounded-3xl border border-border bg-surface p-5 pl-7 shadow-soft sm:p-6 sm:pl-8"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-6 left-0 w-1 rounded-r-full ${handled ? 'bg-leaf' : 'bg-accent'}`}
      />

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 id={`${id}-from`} className="text-xl leading-snug break-words">
            {item.name}
          </h2>
          <p className="mt-0.5 text-sm break-all text-fg-muted">{item.email}</p>
        </div>
        <p className="flex flex-wrap items-center gap-2">
          <span className={`${CHIP} ${safety ? 'bg-madder/10 text-madder' : 'bg-accent/15 text-accent-ink'}`}>
            {safety && <ShieldExclamationPoint aria-hidden="true" className="size-3.5" />}
            {adminContact.topics[item.topic] ?? item.topic}
          </span>
          <span className={`${CHIP} bg-fg/5 font-mono tracking-wide text-fg-muted`}>{copy.reference(item.reference)}</span>
        </p>
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-fg">
        <span>
          {handled
            ? copy.handled(whenLabel(item.handledAt, now), item.handledBy?.name)
            : copy.sent(whenLabel(item.createdAt, now))}
        </span>
        {overdue && (
          <span className={`${CHIP} bg-madder/10 text-madder`}>
            <TimerOff aria-hidden="true" className="size-3.5" />
            {copy.overdue}
          </span>
        )}
      </p>

      <p
        id={`${id}-message`}
        className={`mt-4 max-w-3xl break-words whitespace-pre-line text-fg ${long && !open ? 'line-clamp-4' : ''}`}
      >
        {item.message}
      </p>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-message`}
          onClick={() => setOpen((value) => !value)}
          className={`mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full text-sm font-semibold text-accent-ink hover:underline ${FOCUS_RING}`}
        >
          {open ? copy.less : copy.more}
          <ChevronDown
            aria-hidden="true"
            className={`size-4 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          />
        </button>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <a href={replyHref(item, copy.replySubject)} className={`${PILL} text-fg hover:text-accent-ink`}>
          <StitchBorder className="text-fg-muted transition-colors group-hover:text-accent group-focus-visible:text-accent" />
          <Mail aria-hidden="true" className="size-4" />
          {copy.reply}
          {about}
        </a>
        <button
          ref={buttonRef}
          type="button"
          aria-disabled={saving || undefined}
          onClick={() => !saving && onMove(item)}
          className={`${PILL} aria-disabled:cursor-wait aria-disabled:opacity-70 ${handled ? 'border border-border text-fg hover:border-accent hover:text-accent-ink' : 'thread-shine bg-accent text-indigo'}`}
        >
          {handled ? <Undo2 aria-hidden="true" className="size-4" /> : <Check aria-hidden="true" className="size-4" />}
          {saving ? copy.saving : handled ? copy.reopen : copy.handle}
          {about}
        </button>
      </div>
      {problem && (
        <p role="alert" className="mt-3 text-sm font-semibold text-madder">
          {problem}
        </p>
      )}
    </article>
  )
}
