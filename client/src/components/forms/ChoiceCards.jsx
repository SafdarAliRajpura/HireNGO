import { useId } from 'react'
import StitchBorder from '../thread/StitchBorder.jsx'
import { describedBy } from './fieldStyles.js'
import FieldMessage from './FieldMessage.jsx'

/**
 * A set of radio buttons drawn as cards, inside a fieldset whose legend is `legend`.
 * options: [{ value, label, description, icon }] (icon: a Lucide component).
 * id goes on the first radio, so an ErrorSummary can link to the group.
 * The chosen card gets a marigold fill and a stitched edge; arrow keys move between cards,
 * as with any radio group.
 */
export default function ChoiceCards({
  id,
  name,
  legend,
  hint,
  error,
  options,
  value,
  onChange,
  columns = 2,
  className = '',
}) {
  const autoId = useId()
  const groupId = id ?? autoId
  const hintId = hint ? `${groupId}-hint` : null
  const errorId = error ? `${groupId}-error` : null

  return (
    <fieldset className={className} aria-describedby={describedBy(hintId, errorId)}>
      <legend className="text-sm font-semibold text-fg">{legend}</legend>
      <FieldMessage id={hintId}>{hint}</FieldMessage>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      <div className={`mt-2 grid gap-3 ${columns === 2 ? 'sm:grid-cols-2' : ''}`}>
        {options.map((option, index) => {
          const Icon = option.icon
          const checked = value === option.value
          return (
            <label
              key={option.value}
              className={`group relative flex cursor-pointer gap-4 rounded-2xl border bg-surface p-4 transition-colors duration-150 hover:border-fg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-ink has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-bg motion-reduce:transition-none ${checked ? 'border-accent bg-accent/10' : error ? 'border-2 border-madder' : 'border-border'}`}
            >
              {checked && <StitchBorder inset={5} radius={16} run={false} className="text-accent-ink/60" />}
              <input
                id={index === 0 ? groupId : undefined}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                aria-invalid={error ? true : undefined}
                className="peer sr-only"
              />
              {Icon && (
                <span
                  aria-hidden="true"
                  className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors ${checked ? 'bg-accent text-indigo' : 'bg-bg text-accent-ink'}`}
                >
                  <Icon className="size-5" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-fg">{option.label}</span>
                {option.description && <span className="mt-0.5 block text-sm text-fg-muted">{option.description}</span>}
              </span>
              <span
                aria-hidden="true"
                className={`mt-1 inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${checked ? 'border-accent-ink' : 'border-fg-muted'}`}
              >
                <span className={`size-2.5 rounded-full bg-accent-ink ${checked ? '' : 'opacity-0'}`} />
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
