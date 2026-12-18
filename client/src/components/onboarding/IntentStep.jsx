import { BriefcaseBusiness, Check, HandHeart, Puzzle } from 'lucide-react'
import { toggle } from '../../lib/talentProfile.js'
import StitchBorder from '../thread/StitchBorder.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'

const ICONS = { BriefcaseBusiness, HandHeart, Puzzle }

/**
 * Step 1: paid roles, volunteering or both, as checkbox cards. Projects shows as "coming soon"
 * and cannot be picked yet. id goes on the first checkbox, so an error summary can link to it.
 */
export default function IntentStep({ copy, id, value, onChange, error }) {
  const order = copy.options.map((option) => option.value)
  const errorId = error ? `${id}-error` : undefined

  return (
    <fieldset aria-describedby={errorId}>
      <legend className="text-sm font-semibold text-fg">{copy.legend}</legend>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      <div className="mt-3 grid gap-3">
        {copy.options.map((option, index) => {
          const Icon = ICONS[option.icon]
          const soon = Boolean(option.soon)
          const checked = !soon && value.includes(option.value)
          return (
            <label
              key={option.value}
              className={`relative flex gap-4 rounded-2xl border p-4 transition-colors duration-150 motion-reduce:transition-none ${soon ? 'cursor-not-allowed border-dashed border-border bg-bg/60' : 'cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-ink has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface'} ${checked ? 'border-accent bg-accent/10' : soon ? '' : 'border-border bg-surface hover:border-fg-muted'}`}
            >
              {checked && <StitchBorder inset={5} radius={16} run={false} className="text-accent-ink/60" />}
              <input
                id={index === 0 ? id : undefined}
                type="checkbox"
                name="intents"
                value={option.value}
                checked={checked}
                disabled={soon}
                onChange={(event) => onChange(toggle(value, option.value, event.target.checked, order))}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors ${checked ? 'bg-accent text-indigo' : 'bg-bg text-accent-ink'}`}
              >
                {Icon && <Icon className="size-5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block font-semibold ${soon ? 'text-fg-muted' : 'text-fg'}`}>{option.label}</span>
                <span className="mt-0.5 block text-sm text-fg-muted">{option.description}</span>
                {soon && (
                  <span className="mt-2 inline-flex rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-semibold text-accent-ink">
                    {option.soon}
                  </span>
                )}
              </span>
              {!soon && (
                <span
                  aria-hidden="true"
                  className={`mt-1 inline-flex size-5 shrink-0 items-center justify-center rounded-md border-2 ${checked ? 'border-accent-ink bg-accent-ink text-surface' : 'border-fg-muted'}`}
                >
                  {checked && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              )}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
