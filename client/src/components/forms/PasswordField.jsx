import { Eye, EyeOff } from 'lucide-react'
import { forwardRef, useState } from 'react'
import { forms } from '../../data/forms.js'
import { CONTROL, FOCUS_RING } from './fieldStyles.js'
import FormField from './FormField.jsx'

/**
 * A labelled password input with a "Show password" toggle inside it (a pressed/unpressed
 * button, so its name stays the same). Other props go to the <input>; set autoComplete to
 * "current-password" or "new-password".
 */
const PasswordField = forwardRef(function PasswordField(
  { id, label, hint, error, optional, className = '', ...inputProps },
  ref,
) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye

  return (
    <FormField id={id} label={label} hint={hint} error={error} optional={optional} className={className}>
      {(field) => (
        <div className="relative">
          <input
            ref={ref}
            id={field.id}
            type={visible ? 'text' : 'password'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={field.invalid || undefined}
            aria-describedby={field.describedBy}
            className={`${CONTROL} h-12 pr-14 pl-4`}
            {...inputProps}
          />
          <button
            type="button"
            onClick={() => setVisible((shown) => !shown)}
            aria-label={forms.password.show}
            aria-pressed={visible}
            aria-controls={field.id}
            className={`absolute top-1/2 right-1 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-fg-muted transition-colors hover:text-fg ${FOCUS_RING}`}
          >
            <Icon className="size-5" />
          </button>
        </div>
      )}
    </FormField>
  )
})

export default PasswordField
