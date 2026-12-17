import { useId } from 'react'
import { forms } from '../../data/forms.js'
import { describedBy } from './fieldStyles.js'
import FieldMessage from './FieldMessage.jsx'

/**
 * The frame around one input: label, optional hint, error message, then the control.
 * children is a function that gets { id, invalid, describedBy } to put on the control.
 * id: the control's id (made up when not given); errors in an ErrorSummary link to it.
 */
export default function FormField({ id, label, hint, error, optional = false, className = '', children }) {
  const autoId = useId()
  const controlId = id ?? autoId
  const hintId = hint ? `${controlId}-hint` : null
  const errorId = error ? `${controlId}-error` : null

  return (
    <div className={className}>
      <label htmlFor={controlId} className="block text-sm font-semibold text-fg">
        {label}
        {optional && <span className="font-normal text-fg-muted"> {forms.optional}</span>}
      </label>
      <FieldMessage id={hintId}>{hint}</FieldMessage>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      <div className="mt-2">
        {children({ id: controlId, invalid: Boolean(error), describedBy: describedBy(hintId, errorId) })}
      </div>
    </div>
  )
}
