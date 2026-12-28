import { Check } from 'lucide-react'
import { sdgCopy } from '../../data/sdgs.js'
import { allSdgs, toggleSdg } from '../../lib/sdgs.js'
import FieldMessage from '../forms/FieldMessage.jsx'
import SdgBadge from './SdgBadge.jsx'

/**
 * The 17 UN goals as checkbox tiles, up to `max` picked. A picked tile takes on its goal's colour
 * and shows a tick; once `max` are picked the rest are switched off until one is unticked, and a
 * line under the hint says so. id goes on the first checkbox. value: the picked goal numbers.
 */
export default function SdgPicker({ id, name = 'sdgs', legend, hint, value, onChange, error, max }) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const countId = `${id}-count`
  const full = value.length >= max

  return (
    <fieldset className="min-w-0" aria-describedby={[hintId, errorId, countId].filter(Boolean).join(' ')}>
      <legend className="text-sm font-semibold text-fg">{legend}</legend>
      <FieldMessage id={hintId}>{hint}</FieldMessage>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      <p id={countId} aria-live="polite" className="mt-2 text-xs font-semibold text-fg-muted">
        {sdgCopy.picker.count(value.length, max)}
        {full && <span className="font-normal"> · {sdgCopy.picker.full(max)}</span>}
      </p>

      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {allSdgs().map((goal, index) => {
          const checked = value.includes(goal.id)
          const disabled = full && !checked
          return (
            <label
              key={goal.id}
              style={{ '--goal': goal.colour, '--goal-ink': goal.ink }}
              className={`relative flex min-h-14 items-center gap-3 rounded-2xl border p-2.5 pr-10 transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-ink has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface motion-reduce:transition-none ${checked ? 'border-[color:var(--goal)] bg-[color-mix(in_oklab,var(--goal)_10%,var(--surface))] shadow-[inset_0_0_0_1px_var(--goal)]' : 'border-border bg-surface'} ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-[color:var(--goal)]'}`}
            >
              <input
                id={index === 0 ? id : undefined}
                type="checkbox"
                name={name}
                value={goal.id}
                checked={checked}
                disabled={disabled}
                onChange={(event) => onChange(toggleSdg(value, goal.id, event.target.checked))}
                className="sr-only"
              />
              <SdgBadge id={goal.id} size="lg" className="rounded-xl" />
              <span className="text-sm leading-snug font-semibold text-fg">
                <span className="sr-only">{sdgCopy.spokenPrefix(goal)} </span>
                {goal.name}
              </span>
              <span
                aria-hidden="true"
                className={`absolute top-1/2 right-3 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded-full ${checked ? 'bg-[color:var(--goal)] text-[color:var(--goal-ink)]' : 'border-2 border-border'}`}
              >
                {checked && <Check className="size-3.5" strokeWidth={3} />}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
