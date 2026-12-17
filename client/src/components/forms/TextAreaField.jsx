import { forwardRef } from 'react'
import { forms } from '../../data/forms.js'
import { CONTROL, describedBy } from './fieldStyles.js'
import FormField from './FormField.jsx'

const formatCount = new Intl.NumberFormat('en-IN')

/**
 * A labelled text area. With `maxLength` it shows "120 of 2,000 characters" below it, and
 * lets people type past the limit (the text turns madder) rather than cutting them off.
 * Pass `value` to count; other props go to the <textarea>.
 */
const TextAreaField = forwardRef(function TextAreaField(
  { id, label, hint, error, optional, className = '', rows = 5, maxLength, value = '', ...textareaProps },
  ref,
) {
  const count = [...value].length
  const over = maxLength ? count - maxLength : 0

  return (
    <FormField id={id} label={label} hint={hint} error={error} optional={optional} className={className}>
      {(field) => {
        const counterId = maxLength ? `${field.id}-count` : null
        return (
          <>
            <textarea
              ref={ref}
              id={field.id}
              rows={rows}
              value={value}
              aria-invalid={field.invalid || over > 0 || undefined}
              aria-describedby={describedBy(field.describedBy, counterId)}
              className={`${CONTROL} min-h-28 resize-y px-4 py-3 leading-relaxed`}
              {...textareaProps}
            />
            {maxLength && (
              <p
                id={counterId}
                className={`mt-1.5 text-right text-sm tabular-nums ${over > 0 ? 'font-semibold text-madder' : 'text-fg-muted'}`}
              >
                {over > 0
                  ? `${formatCount.format(over)} ${forms.counter.over}`
                  : `${formatCount.format(count)} ${forms.counter.of} ${formatCount.format(maxLength)} ${forms.counter.characters}`}
              </p>
            )}
          </>
        )
      }}
    </FormField>
  )
})

export default TextAreaField
