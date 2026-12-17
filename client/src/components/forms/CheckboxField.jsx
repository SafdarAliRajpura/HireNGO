import { Check } from 'lucide-react'
import { forwardRef, useId } from 'react'
import { describedBy, FOCUS_RING } from './fieldStyles.js'
import FieldMessage from './FieldMessage.jsx'

/**
 * A checkbox with its label beside it, and an optional hint and error underneath. The whole
 * row is the touch target. `label` may hold links (to the Terms, say). Other props go to the
 * <input>.
 */
const CheckboxField = forwardRef(function CheckboxField(
  { id, label, hint, error, className = '', ...inputProps },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  const hintId = hint ? `${inputId}-hint` : null
  const errorId = error ? `${inputId}-error` : null

  return (
    <div className={className}>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      <div className={`flex min-h-11 items-start gap-3 ${error ? 'mt-2' : ''}`}>
        <span className="relative mt-0.5 inline-flex shrink-0">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(hintId, errorId)}
            className={`peer size-6 cursor-pointer appearance-none rounded-md border-2 border-fg-muted bg-surface transition-colors duration-150 checked:border-accent checked:bg-accent hover:border-fg disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-madder motion-reduce:transition-none ${FOCUS_RING}`}
            {...inputProps}
          />
          <Check
            aria-hidden="true"
            strokeWidth={3}
            className="pointer-events-none absolute inset-1 size-4 text-indigo opacity-0 peer-checked:opacity-100"
          />
        </span>
        <div>
          <label htmlFor={inputId} className="cursor-pointer text-base leading-snug text-fg">
            {label}
          </label>
          <FieldMessage id={hintId}>{hint}</FieldMessage>
        </div>
      </div>
    </div>
  )
})

export default CheckboxField
