import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { jobSorts } from '../../data/jobOptions.js'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/** The listing's sort order, beside the result count. */
export default function SortSelect({ label, value, onChange }) {
  const selectId = useId()

  return (
    <div className="flex items-center gap-3">
      <label htmlFor={selectId} className="text-sm font-semibold whitespace-nowrap text-fg-muted">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`h-10 appearance-none rounded-full border border-border bg-surface pr-10 pl-4 text-sm font-semibold text-fg ${FOCUS_RING}`}
        >
          {jobSorts.map((sort) => (
            <option key={sort.id} value={sort.id}>
              {sort.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-fg-muted" />
      </div>
    </div>
  )
}
