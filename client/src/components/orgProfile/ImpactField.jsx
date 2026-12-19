import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { forms } from '../../data/forms.js'
import { IMPACT_MAX, impactRow } from '../../lib/orgProfile.js'
import Button from '../forms/Button.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'
import TextField from '../forms/TextField.jsx'

/**
 * Up to four impact figures, each a figure ("1,200") and what it counts ("children taught"),
 * with a button to remove it and one to add another. A blank row is not sent. Focus goes to a
 * new row's figure, and back to "Add a figure" when a row is removed.
 * rows: [{ key, value, label }]. errors and idFor are keyed as the server keys them
 * ("impact.0.value"); idFor('impact') is the add button's id.
 */
export default function ImpactField({ copy, rows, onChange, errors, idFor }) {
  // The id to focus once the change has rendered.
  const focusNext = useRef(null)
  const hintId = `${idFor('impact')}-hint`
  const errorId = errors.impact ? `${idFor('impact')}-error` : undefined

  useEffect(() => {
    if (!focusNext.current) return
    document.getElementById(focusNext.current)?.focus()
    focusNext.current = null
  })

  const update = (index, patch) => onChange(rows.map((row, at) => (at === index ? { ...row, ...patch } : row)))

  function add() {
    focusNext.current = idFor(`impact.${rows.length}.value`)
    onChange([...rows, impactRow()])
  }

  function remove(index) {
    focusNext.current = idFor('impact')
    onChange(rows.filter((_, at) => at !== index))
  }

  return (
    <fieldset className="min-w-0" aria-describedby={[hintId, errorId].filter(Boolean).join(' ')}>
      <legend className="text-sm font-semibold text-fg">
        {copy.legend}
        <span className="font-normal text-fg-muted"> {forms.optional}</span>
      </legend>
      <FieldMessage id={hintId}>{copy.hint}</FieldMessage>
      <FieldMessage id={errorId} kind="error">
        {errors.impact}
      </FieldMessage>
      {rows.length > 0 && (
        <ol className="mt-4 space-y-3">
          {rows.map((row, index) => (
            <li
              key={row.key}
              role="group"
              aria-label={copy.figure(index + 1)}
              className="grid gap-4 rounded-2xl border border-border bg-bg/60 p-4 sm:grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_auto] sm:items-end"
            >
              <TextField
                id={idFor(`impact.${index}.value`)}
                label={copy.value.label}
                error={errors[`impact.${index}.value`]}
                value={row.value}
                onChange={(event) => update(index, { value: event.target.value })}
                autoComplete="off"
              />
              <TextField
                id={idFor(`impact.${index}.label`)}
                label={copy.label.label}
                error={errors[`impact.${index}.label`]}
                value={row.label}
                onChange={(event) => update(index, { label: event.target.value })}
                autoComplete="off"
              />
              <Button
                variant="quiet"
                icon={Trash2}
                aria-label={copy.remove(index + 1)}
                onClick={() => remove(index)}
                className="justify-self-start px-3.5"
              />
            </li>
          ))}
        </ol>
      )}
      {rows.length < IMPACT_MAX ? (
        <Button id={idFor('impact')} variant="secondary" icon={Plus} onClick={add} className="mt-4">
          {copy.add}
        </Button>
      ) : (
        <p id={idFor('impact')} tabIndex={-1} className="mt-4 text-sm text-fg-muted focus:outline-none">
          {copy.full}
        </p>
      )}
    </fieldset>
  )
}
