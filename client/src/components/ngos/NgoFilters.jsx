import { ChevronDown, RotateCcw } from 'lucide-react'
import { useId } from 'react'
import { ngoDirectory } from '../../data/ngos.js'
import { indianStates } from '../../data/places.js'
import CauseChips from '../jobs/CauseChips.jsx'
import SdgSelect from '../sdg/SdgSelect.jsx'

const copy = ngoDirectory.filters
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
const LEGEND = 'text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase'

/**
 * The directory's cause chips, UN goal and state. Every change calls onChange({ key: value });
 * an empty value clears that filter. category is a list of cause ids.
 */
export default function NgoFilters({ filters, onChange, onClear, hasFilters }) {
  const stateId = useId()

  return (
    <div className="space-y-6">
      <CauseChips
        selected={filters.category}
        onChange={(category) => onChange({ category })}
        legend={copy.causes}
        allLabel={copy.allCauses}
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-full flex-wrap items-end gap-4 sm:w-auto">
          <SdgSelect
            label={copy.sdg}
            value={filters.sdg}
            onChange={(sdg) => onChange({ sdg })}
            className="w-full sm:w-auto"
            selectClassName="h-10 w-full sm:w-72"
          />
          <div className="w-full sm:w-auto">
            <label htmlFor={stateId} className={`mb-2 block ${LEGEND}`}>
              {copy.state}
            </label>
            <div className="relative">
              <select
                id={stateId}
                value={filters.state}
                onChange={(event) => onChange({ state: event.target.value })}
                className={`h-10 w-full appearance-none rounded-full border border-border bg-bg/70 pr-10 pl-4 text-sm font-semibold text-fg sm:w-72 ${FOCUS_RING}`}
              >
                <option value="">{copy.anyState}</option>
                {indianStates.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-fg-muted" />
            </div>
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={onClear}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent/10 motion-reduce:transition-none ${FOCUS_RING}`}
          >
            <RotateCcw className="size-4" />
            {copy.clear}
          </button>
        )}
      </div>
    </div>
  )
}
