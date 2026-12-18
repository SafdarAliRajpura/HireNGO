import { ChevronDown, RotateCcw } from 'lucide-react'
import { useId } from 'react'
import { categories } from '../../data/categories.js'
import { iconMap } from '../../data/iconMap.js'
import { jobSorts, jobTypes, workModes } from '../../data/jobOptions.js'
import { pages } from '../../data/pages.js'
import { deepenForWhiteText } from '../../lib/color.js'
import { toggleCause } from '../../lib/jobFilters.js'
import SegmentedControl from './SegmentedControl.jsx'

const copy = pages.jobs.filters
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
const LEGEND = 'text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase'

// "All causes" first, then each cause. Several causes can be picked at once; "All causes" clears
// them. Selected cause chips fill with their dye, deepened where
// needed so white text keeps AA (as in the hero). "All causes" fills like the type toggles:
// indigo by day, marigold at night.
const CHIP = `group inline-flex items-center gap-2 rounded-full border border-border bg-bg/70 py-1.5 pr-3.5 pl-3 text-sm font-medium whitespace-nowrap text-fg transition-colors duration-300 motion-reduce:transition-none ${FOCUS_RING}`
const DYED =
  'hover:border-[color:var(--dye)] aria-pressed:border-[color:var(--fill)] aria-pressed:bg-[color:var(--fill)] aria-pressed:text-white'
const ALL =
  'hover:border-fg/40 aria-pressed:border-indigo aria-pressed:bg-indigo aria-pressed:text-bg dark:aria-pressed:border-accent dark:aria-pressed:bg-accent dark:aria-pressed:text-indigo'
const CAUSES = [
  { id: '', label: copy.allCauses, Icon: null },
  ...categories.map((category) => ({
    ...category,
    Icon: iconMap[category.icon],
    fill: deepenForWhiteText(category.dye),
  })),
]
const TYPES = [{ id: '', label: copy.allTypes }, ...jobTypes]
const MODES = [{ id: '', label: copy.anyMode }, ...workModes]

/**
 * Cause chips, type and work mode toggles, and the sort order. Every change calls
 * onChange({ key: value }); an empty value clears that filter. category is a list of cause ids.
 */
export default function JobFilters({ filters, onChange, onClear, hasFilters }) {
  const causesId = useId()
  const sortId = useId()

  return (
    <div className="space-y-6">
      <div>
        <p id={causesId} className={LEGEND}>
          {copy.causes}
        </p>
        {/* One scrolling row on phones, wrapped rows from md up. */}
        <ul
          aria-labelledby={causesId}
          className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {CAUSES.map((cause) => {
            const { Icon } = cause
            const pressed = cause.id ? filters.category.includes(cause.id) : filters.category.length === 0
            return (
              <li key={cause.id || 'all'} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => onChange({ category: cause.id ? toggleCause(filters.category, cause.id) : [] })}
                  style={cause.id ? { '--dye': cause.dye, '--fill': cause.fill } : undefined}
                  className={`${CHIP} ${cause.id ? DYED : ALL}`}
                >
                  {Icon && <Icon className="size-4 text-fg-muted transition-colors group-aria-pressed:text-white" />}
                  {cause.label}
                  {cause.id && (
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-[color:var(--dye)] group-aria-pressed:bg-white"
                    />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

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
