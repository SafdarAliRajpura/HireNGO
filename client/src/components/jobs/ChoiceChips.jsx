import { useId } from 'react'

// Checked: indigo with khadi text by day, marigold with indigo text at night, as the cause chips'
// "All causes" does.
const PILL =
  'block cursor-pointer rounded-full border px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-accent-ink peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface motion-reduce:transition-none'
const CHECKED = 'border-indigo bg-indigo text-bg dark:border-accent dark:bg-accent dark:text-indigo'
const UNCHECKED = 'border-border bg-bg/70 text-fg-muted hover:border-fg/40 hover:text-fg'

/**
 * One choice from a few, as pills that wrap onto a new row when the column is narrow, built on
 * native radio buttons so the arrow keys move between them. options: [{ id, label }]; an id of
 * '' stands for "any".
 */
export default function ChoiceChips({ legend, options, value, onChange }) {
  const name = useId()

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = value === option.id
          return (
            <label key={option.id || 'any'} className="relative">
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={checked}
                onChange={() => onChange(option.id)}
                className="peer sr-only"
              />
              <span className={`${PILL} ${checked ? CHECKED : UNCHECKED}`}>{option.label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
