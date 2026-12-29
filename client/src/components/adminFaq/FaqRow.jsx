import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { adminFaq } from '../../data/adminFaq.js'

const copy = adminFaq.row
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
const ROUND = `grid size-11 place-items-center rounded-full border border-border text-fg transition-colors hover:border-accent hover:text-accent-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border disabled:hover:text-fg motion-reduce:transition-none ${FOCUS_RING}`
const PILL = `inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold text-fg transition-colors hover:border-accent hover:text-accent-ink motion-reduce:transition-none ${FOCUS_RING}`

// Where focus goes when a button asked for is disabled: a question moved to the top has no "up".
const FALLBACKS = { up: ['up', 'down', 'edit'], down: ['down', 'up', 'edit'], edit: ['edit'], toggle: ['toggle'] }

/**
 * One question on the staff FAQ screen: its number in the group, the question, the start of the
 * answer and whether it is hidden, with buttons to move it up or down, edit it, and hide or show
 * it. focus ({ target, n }) asks for focus on one of its buttons after a change redraws the list.
 */
export default function FaqRow({ faq, position, first, last, busy, focus, onMove, onEdit, onToggle }) {
  const upRef = useRef(null)
  const downRef = useRef(null)
  const editRef = useRef(null)
  const toggleRef = useRef(null)

  useEffect(() => {
    if (!focus) return
    const buttons = { up: upRef, down: downRef, edit: editRef, toggle: toggleRef }
    for (const name of FALLBACKS[focus.target] ?? ['edit']) {
      const button = buttons[name].current
      if (button && !button.disabled) {
        button.focus()
        return
      }
    }
  }, [focus])

  return (
    <li
      aria-busy={busy || undefined}
      className={`rounded-3xl border bg-surface p-5 shadow-soft sm:p-6 ${faq.visible ? 'border-border' : 'border-dashed border-fg/25'}`}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <span aria-hidden="true" className="w-6 shrink-0 pt-0.5 font-semibold text-accent-ink tabular-nums">
          {copy.position(position)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className={`text-lg leading-snug break-words ${faq.visible ? '' : 'text-fg-muted'}`}>{faq.question}</h2>
          {!faq.visible && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-fg/5 px-3 py-1 text-xs font-semibold text-fg-muted">
              <EyeOff aria-hidden="true" className="size-3.5" />
              {copy.hidden}
              <span className="font-normal">· {copy.hiddenNote}</span>
            </p>
          )}
          <p className="mt-2 line-clamp-3 text-sm break-words whitespace-pre-line text-fg-muted">{faq.answer}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 sm:pl-10">
        <button
          ref={upRef}
          type="button"
          onClick={() => onMove('up')}
          disabled={first}
          aria-label={copy.moveUp(faq.question)}
          className={ROUND}
        >
          <ArrowUp className="size-4" />
        </button>
        <button
          ref={downRef}
          type="button"
          onClick={() => onMove('down')}
          disabled={last}
          aria-label={copy.moveDown(faq.question)}
          className={ROUND}
        >
          <ArrowDown className="size-4" />
        </button>
        <button ref={editRef} type="button" onClick={onEdit} aria-label={copy.editLabel(faq.question)} className={PILL}>
          <Pencil aria-hidden="true" className="size-4" />
          {copy.edit}
        </button>
        <button
          ref={toggleRef}
          type="button"
          onClick={onToggle}
          aria-label={faq.visible ? copy.hideLabel(faq.question) : copy.showLabel(faq.question)}
          className={PILL}
        >
          {faq.visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
          {faq.visible ? copy.hide : copy.show}
        </button>
        {busy && <span className="text-sm text-fg-muted">{copy.working}</span>}
      </div>
    </li>
  )
}
