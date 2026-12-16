import { useId } from 'react'

/**
 * A row of mutually exclusive options drawn as one pill, built on native radio buttons so the
 * arrow keys move between them. options: [{ id, label }]; an id of '' stands for "any".
 */
export default function SegmentedControl({ legend, options, value, onChange, className = '' }) {
  const name = useId()

  return (
    <fieldset className={`min-w-0 ${className}`}>
      <legend className="mb-2 text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase">{legend}</legend>
      <div className="flex w-full rounded-full border border-border bg-bg/70 p-1 sm:inline-flex sm:w-auto">
        {options.map((option) => {
          const checked = value === option.id
          return (
            <label key={option.id || 'any'} className="relative flex-1 sm:flex-none">
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={checked}
                onChange={() => onChange(option.id)}
                className="peer sr-only"
              />
              {/* Checked: indigo with khadi text by day, marigold with indigo text at night. */}
              <span
                className={`block cursor-pointer rounded-full px-3 py-1.5 text-center text-sm font-semibold whitespace-nowrap transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-accent-ink peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-bg motion-reduce:transition-none sm:px-4 ${
                  checked ? 'bg-indigo text-bg dark:bg-accent dark:text-indigo' : 'text-fg-muted hover:text-fg'
                }`}
              >
                {option.label}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
