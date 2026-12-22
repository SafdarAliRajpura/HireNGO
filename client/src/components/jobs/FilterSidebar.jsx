import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useId, useState } from 'react'
import { flushSync } from 'react-dom'
import { pages } from '../../data/pages.js'
import { activeFilterCount } from '../../lib/jobFilters.js'
import JobFilters from './JobFilters.jsx'

const copy = pages.jobs.filters
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'
const FOCUS_RING_SURFACE =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * The listing's filters. From lg they sit in a sidebar beside the results. On phones and tablets a
 * "Filters" button, with how many are on, opens them above the results, and "Show …" closes them
 * and goes to the results. count is the number of results, once known.
 */
export default function FilterSidebar({ filters, onChange, onClear, count, onShowResults }) {
  const panelId = useId()
  const headingId = useId()
  const [open, setOpen] = useState(false)
  const active = activeFilterCount(filters)

  // Close first, so the scroll to the results measures the page without the open filters.
  function showResults() {
    flushSync(() => setOpen(false))
    onShowResults()
  }

  return (
    <aside aria-labelledby={headingId}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={`flex h-12 w-full items-center justify-between gap-3 rounded-full border border-border bg-surface px-5 font-semibold text-fg shadow-soft lg:hidden ${FOCUS_RING}`}
      >
        <span className="inline-flex items-center gap-2.5">
          <SlidersHorizontal className="size-4 text-fg-muted" />
          {copy.toggle}
          {active > 0 && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-indigo">{copy.active(active)}</span>
          )}
        </span>
        <ChevronDown
          className={`size-4 text-fg-muted transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <div
        id={panelId}
        className={`${open ? 'block' : 'hidden'} mt-4 rounded-3xl border border-border bg-surface p-4 shadow-soft sm:p-6 lg:mt-0 lg:block lg:p-5`}
      >
        <div className="mb-6 flex min-h-10 items-center justify-between gap-4">
          <h2 id={headingId} className="text-xl leading-tight">
            {copy.label}
          </h2>
          {active > 0 && (
            <button
              type="button"
              onClick={onClear}
              className={`-mr-2 inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent/10 motion-reduce:transition-none ${FOCUS_RING_SURFACE}`}
            >
              <RotateCcw className="size-4" />
              {copy.clear}
            </button>
          )}
        </div>

        <JobFilters filters={filters} onChange={onChange} />

        <button
          type="button"
          onClick={showResults}
          className={`thread-shine mt-8 inline-flex h-12 w-full items-center justify-center rounded-full bg-accent px-6 font-semibold text-indigo lg:hidden ${FOCUS_RING_SURFACE}`}
        >
          {copy.show(count)}
        </button>
      </div>
    </aside>
  )
}
