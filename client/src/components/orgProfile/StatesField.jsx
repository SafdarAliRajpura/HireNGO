import { Plus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { forms } from '../../data/forms.js'
import { indianStates } from '../../data/places.js'
import Button from '../forms/Button.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'
import SelectField from '../forms/SelectField.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * The states and union territories an NGO works in, which is optional: the picked ones as
 * chips with a remove button each, then a list of the rest and an Add button. A button, not the
 * list's change, adds the state, so moving through the list with the arrow keys adds nothing.
 * id goes on the list. value: the picked states, kept in the list's order.
 */
export default function StatesField({ copy, id, value, onChange, error }) {
  const [choice, setChoice] = useState('')
  const [status, setStatus] = useState('')
  const selectRef = useRef(null)
  const hintId = `${id}-hint`
  const errorId = error ? `${id}-error` : undefined
  const remaining = indianStates.filter((state) => !value.includes(state))

  function add() {
    if (!choice) return
    onChange(indianStates.filter((state) => value.includes(state) || state === choice))
    setStatus(copy.added(choice))
    setChoice('')
  }

  function remove(state) {
    onChange(value.filter((picked) => picked !== state))
    setStatus(copy.removed(state))
    // The chip and its button go, so focus moves to the list.
    selectRef.current?.focus()
  }

  return (
    <fieldset className="min-w-0" aria-describedby={[hintId, errorId].filter(Boolean).join(' ')}>
      <legend className="text-sm font-semibold text-fg">
        {copy.label}
        <span className="font-normal text-fg-muted"> {forms.optional}</span>
      </legend>
      <FieldMessage id={hintId}>{copy.hint}</FieldMessage>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      {value.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {value.map((state) => (
            <li
              key={state}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-bg py-1 pr-1 pl-3.5 text-sm font-semibold text-fg"
            >
              {state}
              <button
                type="button"
                onClick={() => remove(state)}
                aria-label={copy.remove(state)}
                className={`inline-flex size-8 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-accent/15 hover:text-fg motion-reduce:transition-none ${FOCUS_RING}`}
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {remaining.length > 0 && (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <SelectField
            ref={selectRef}
            id={id}
            label={copy.add}
            options={remaining.map((state) => ({ value: state, label: state }))}
            value={choice}
            onChange={(event) => setChoice(event.target.value)}
            className="min-w-0 flex-1 basis-56 sm:max-w-sm"
          />
          <Button variant="secondary" icon={Plus} onClick={add} disabled={!choice}>
            {copy.addButton}
          </Button>
        </div>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
    </fieldset>
  )
}
