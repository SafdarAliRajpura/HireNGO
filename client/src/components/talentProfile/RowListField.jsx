import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { forms } from '../../data/forms.js'
import { talentProfile } from '../../data/talentProfile.js'
import Button from '../forms/Button.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'

/**
 * A list the person builds row by row (roles, courses, languages, links): each row is a card of
 * fields with Remove, and "Add" below until the list is full. A blank row is not sent. Focus
 * goes to a new row's first field, and back to Add when a row is removed.
 * rows: [{ key, … }]. newRow() makes an empty row. children(row, index, update) draws a row's
 * fields; update(patch) changes that row. errors and idFor are keyed as the server keys them
 * ("experience.0.title"); idFor(list) is the Add button's id, and errors[list] a problem with
 * the list as a whole. columns: classes for the grid of each row's fields. Each row is a size
 * container, so columns can use @lg: and @xl: to go side by side only when the row is wide.
 */
export default function RowListField({ copy, list, rows, max, newRow, firstField, onChange, errors, idFor, columns = '', children }) {
  // The id to focus once the change has rendered.
  const focusNext = useRef(null)
  const listId = idFor(list)
  const hintId = copy.hint ? `${listId}-hint` : null
  const errorId = errors[list] ? `${listId}-error` : null

  useEffect(() => {
    if (!focusNext.current) return
    document.getElementById(focusNext.current)?.focus()
    focusNext.current = null
  })

  const update = (index) => (patch) => onChange(rows.map((row, at) => (at === index ? { ...row, ...patch } : row)))

  function add() {
    focusNext.current = idFor(`${list}.${rows.length}.${firstField}`)
    onChange([...rows, newRow()])
  }

  function remove(index) {
    focusNext.current = listId
    onChange(rows.filter((_, at) => at !== index))
  }

  return (
    <fieldset className="min-w-0" aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}>
      <legend className="text-sm font-semibold text-fg">
        {copy.legend}
        <span className="font-normal text-fg-muted"> {forms.optional}</span>
      </legend>
      <FieldMessage id={hintId}>{copy.hint}</FieldMessage>
      <FieldMessage id={errorId} kind="error">
        {errors[list]}
      </FieldMessage>
      {rows.length > 0 && (
        <ol className="mt-4 space-y-4">
          {rows.map((row, index) => (
            <li key={row.key} role="group" aria-label={copy.item(index + 1)} className="@container rounded-2xl border border-border bg-bg/60 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p aria-hidden="true" className="text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase">
                  {copy.item(index + 1)}
                </p>
                <Button
                  variant="quiet"
                  icon={Trash2}
                  aria-label={copy.remove(index + 1)}
                  onClick={() => remove(index)}
                  className="-mr-2 min-h-10 px-3 py-1.5 text-sm"
                >
                  {talentProfile.remove}
                </Button>
              </div>
              <div className={`mt-3 grid gap-5 ${columns}`}>{children(row, index, update(index))}</div>
            </li>
          ))}
        </ol>
      )}
      {rows.length < max ? (
        <Button id={listId} variant="secondary" icon={Plus} onClick={add} className="mt-4">
          {copy.add}
        </Button>
      ) : (
        <p id={listId} tabIndex={-1} className="mt-4 text-sm text-fg-muted focus:outline-none">
          {copy.full}
        </p>
      )}
    </fieldset>
  )
}
