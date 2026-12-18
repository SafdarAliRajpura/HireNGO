import { Check } from 'lucide-react'
import { categories } from '../../data/categories.js'
import { iconMap } from '../../data/iconMap.js'
import { deepenForWhiteText } from '../../lib/color.js'
import { toggle } from '../../lib/talentProfile.js'
import FieldMessage from '../forms/FieldMessage.jsx'

// Each cause with its icon, and its dye deepened where needed so white on it keeps AA.
const CAUSES = categories.map((cause) => ({
  ...cause,
  Icon: iconMap[cause.icon],
  fill: deepenForWhiteText(cause.dye),
}))
const ORDER = categories.map((cause) => cause.id)

/**
 * Step 2: the eight causes as checkbox tiles, two across on phones and four from sm up.
 * A picked tile takes on its cause's dye and shows a tick. id goes on the first checkbox.
 * copy: { legend, hint? }.
 */
export default function CausesStep({ copy, id, value, onChange, error }) {
  const errorId = error ? `${id}-error` : undefined
  const hintId = copy.hint ? `${id}-hint` : undefined

  return (
    <fieldset aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}>
      <legend className="text-sm font-semibold text-fg">{copy.legend}</legend>
      <FieldMessage id={hintId}>{copy.hint}</FieldMessage>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CAUSES.map((cause, index) => {
          const { Icon } = cause
          const checked = value.includes(cause.id)
          return (
            <label
              key={cause.id}
              style={{ '--dye': cause.dye, '--fill': cause.fill }}
              className={`relative flex min-h-28 cursor-pointer flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors duration-150 hover:border-[color:var(--dye)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-ink has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface motion-reduce:transition-none ${checked ? 'border-[color:var(--dye)] bg-[color-mix(in_oklab,var(--dye)_10%,var(--surface))] shadow-[inset_0_0_0_1px_var(--dye)]' : 'border-border bg-surface'}`}
            >
              <input
                id={index === 0 ? id : undefined}
                type="checkbox"
                name="causes"
                value={cause.id}
                checked={checked}
                onChange={(event) => onChange(toggle(value, cause.id, event.target.checked, ORDER))}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`inline-flex size-10 items-center justify-center rounded-full transition-colors ${checked ? 'bg-[color:var(--fill)] text-white' : 'bg-bg text-fg-muted'}`}
              >
                {Icon && <Icon className="size-5" />}
              </span>
              <span className="pr-4 text-sm leading-snug font-semibold text-fg">{cause.label}</span>
              <span
                aria-hidden="true"
                className={`absolute top-3 right-3 inline-flex size-5 items-center justify-center rounded-full ${checked ? 'bg-[color:var(--fill)] text-white' : 'border-2 border-border'}`}
              >
                {checked ? <Check className="size-3.5" strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-[color:var(--dye)]" />}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
