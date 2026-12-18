import { Check, Plus } from 'lucide-react'

/**
 * A checkbox drawn as a round chip: a plus while it is off, a tick and an indigo fill (marigold
 * at night) while it is on, so the state never rests on colour alone.
 * onChange(checked) gets the new state. Other props (name, value, id…) go to the input.
 */
export default function CheckChip({ label, checked, onChange, ...inputProps }) {
  const Icon = checked ? Check : Plus
  return (
    <label
      className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border py-2 pr-4 pl-3 text-sm font-semibold transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-ink has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface motion-reduce:transition-none ${checked ? 'border-indigo bg-indigo text-bg dark:border-accent dark:bg-accent dark:text-indigo' : 'border-border bg-bg/70 text-fg hover:border-fg-muted'}`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="sr-only"
        {...inputProps}
      />
      <Icon aria-hidden="true" className={`size-4 shrink-0 ${checked ? '' : 'text-fg-muted'}`} />
      {label}
    </label>
  )
}
