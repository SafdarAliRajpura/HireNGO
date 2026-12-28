import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { sdgCopy } from '../../data/sdgs.js'
import { allSdgs } from '../../lib/sdgs.js'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * The UN goal filter: "Any goal", then the 17 goals by number. value is a goal number or '';
 * onChange gets the same. selectClassName sizes the select to sit with the filters around it.
 */
export default function SdgSelect({ label, value, onChange, className = '', selectClassName = 'h-11 w-full' }) {
  const selectId = useId()

  return (
    <div className={className}>
      <label htmlFor={selectId} className="mb-2 block text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={value === '' ? '' : String(value)}
          onChange={(event) => onChange(event.target.value === '' ? '' : Number(event.target.value))}
          className={`appearance-none truncate rounded-full border border-border bg-bg/70 pr-10 pl-4 text-sm font-semibold text-fg ${selectClassName} ${FOCUS_RING}`}
        >
          <option value="">{sdgCopy.anyGoal}</option>
          {allSdgs().map((goal) => (
            <option key={goal.id} value={goal.id}>
              {sdgCopy.option(goal)}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-fg-muted" />
      </div>
    </div>
  )
}
