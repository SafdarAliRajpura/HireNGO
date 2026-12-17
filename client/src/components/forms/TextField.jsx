import { forwardRef } from 'react'
import { CONTROL } from './fieldStyles.js'
import FormField from './FormField.jsx'

/**
 * A labelled text input (type text, email, url, tel, number, search…). Every other prop
 * (name, value, onChange, autoComplete, required…) goes to the <input>.
 */
const TextField = forwardRef(function TextField(
  { id, label, hint, error, optional, className = '', type = 'text', ...inputProps },
  ref,
) {
  return (
    <FormField id={id} label={label} hint={hint} error={error} optional={optional} className={className}>
      {(field) => (
        <input
          ref={ref}
          id={field.id}
          type={type}
          aria-invalid={field.invalid || undefined}
          aria-describedby={field.describedBy}
          className={`${CONTROL} h-12 px-4`}
          {...inputProps}
        />
      )}
    </FormField>
  )
})

export default TextField
