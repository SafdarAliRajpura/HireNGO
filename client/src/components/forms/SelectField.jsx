import { ChevronDown } from 'lucide-react'
import { forwardRef } from 'react'
import { forms } from '../../data/forms.js'
import { CONTROL } from './fieldStyles.js'
import FormField from './FormField.jsx'

/**
 * A labelled native <select>. options: [{ value, label }]. Unless `placeholder` is false,
 * it starts with an empty "Choose one" option. Other props go to the <select>.
 */
const SelectField = forwardRef(function SelectField(
  { id, label, hint, error, optional, className = '', options, placeholder = forms.choose, ...selectProps },
  ref,
) {
  return (
    <FormField id={id} label={label} hint={hint} error={error} optional={optional} className={className}>
      {(field) => (
        <div className="relative">
          <select
            ref={ref}
            id={field.id}
            aria-invalid={field.invalid || undefined}
            aria-describedby={field.describedBy}
            className={`${CONTROL} h-12 cursor-pointer appearance-none pr-12 pl-4`}
            {...selectProps}
          >
            {placeholder !== false && <option value="">{placeholder}</option>}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-fg-muted"
          />
        </div>
      )}
    </FormField>
  )
})

export default SelectField
