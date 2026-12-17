import { CircleAlert } from 'lucide-react'
import { forwardRef, useId } from 'react'
import { forms } from '../../data/forms.js'

// Moves focus to the field the error is about, without changing the URL.
function focusField(event, id) {
  const field = document.getElementById(id)
  if (!field) return
  event.preventDefault()
  field.focus()
  field.scrollIntoView?.({ block: 'center' })
}

/**
 * The box at the top of a form that lists what needs fixing, each item a link to its field.
 * errors: [{ id, message }], where id is the field's id; an error that is about no field in
 * particular (the server could not be reached, say) has no id and shows as plain text.
 * Renders nothing when empty.
 * Focus it (through the ref) after a failed submit, so keyboard and screen reader users
 * land on it; role="alert" also announces it.
 */
const ErrorSummary = forwardRef(function ErrorSummary({ errors, title = forms.summaryTitle, className = '' }, ref) {
  const titleId = useId()
  if (errors.length === 0) return null

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby={titleId}
      className={`rounded-2xl border-2 border-madder bg-surface p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${className}`}
    >
      <h2 id={titleId} className="flex items-center gap-2 font-sans text-base leading-snug font-bold tracking-normal text-fg">
        <CircleAlert aria-hidden="true" className="size-5 shrink-0 text-madder" />
        {title}
      </h2>
      <ul className="mt-2 space-y-1 pl-7">
        {errors.map((error) => (
          <li key={error.id ?? error.message}>
            {error.id ? (
              <a
                href={`#${error.id}`}
                onClick={(event) => focusField(event, error.id)}
                className="rounded-sm font-semibold text-madder underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:outline-none"
              >
                {error.message}
              </a>
            ) : (
              <span className="font-semibold text-fg">{error.message}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
})

export default ErrorSummary
