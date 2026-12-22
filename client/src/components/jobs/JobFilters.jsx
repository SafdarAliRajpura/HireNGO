import { ChevronDown, RotateCcw } from 'lucide-react'
import { useId } from 'react'
import { jobSorts, jobTypes, workModes } from '../../data/jobOptions.js'
import { pages } from '../../data/pages.js'
import CauseChips from './CauseChips.jsx'
import SegmentedControl from './SegmentedControl.jsx'

const copy = pages.jobs.filters
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
const LEGEND = 'text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase'

const TYPES = [{ id: '', label: copy.allTypes }, ...jobTypes]
const MODES = [{ id: '', label: copy.anyMode }, ...workModes]

/**
 * Cause chips, type and work mode toggles, and the sort order. Every change calls
 * onChange({ key: value }); an empty value clears that filter. category is a list of cause ids.
 */
export default function JobFilters({ filters, onChange, onClear, hasFilters }) {
  const sortId = useId()

  return (
    <div className="space-y-6">
      <CauseChips
        selected={filters.category}
        onChange={(category) => onChange({ category })}
        legend={copy.causes}
        allLabel={copy.allCauses}
      />

      <div className="flex flex-col gap-5 md:flex-row md:flex-wrap md:items-end md:gap-x-8">
        <SegmentedControl
          legend={copy.type}
          options={TYPES}
          value={filters.type}
          onChange={(type) => onChange({ type })}
        />
        <SegmentedControl
          legend={copy.mode}
          options={MODES}
          value={filters.mode}
          onChange={(mode) => onChange({ mode })}
        />

        <div className="flex items-end justify-between gap-4 md:ml-auto">
          <div>
            <label htmlFor={sortId} className={`mb-2 block ${LEGEND}`}>
              {copy.sort}
            </label>
            <div className="relative">
              <select
                id={sortId}
                value={filters.sort}
                onChange={(event) => onChange({ sort: event.target.value })}
                className={`h-10 appearance-none rounded-full border border-border bg-bg/70 pr-10 pl-4 text-sm font-semibold text-fg ${FOCUS_RING}`}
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
    </div>
  )
}
