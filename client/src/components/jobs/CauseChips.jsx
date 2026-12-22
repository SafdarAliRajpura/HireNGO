import { useId } from 'react'
import { categories } from '../../data/categories.js'
import { iconMap } from '../../data/iconMap.js'
import { deepenForWhiteText } from '../../lib/color.js'
import { toggleCause } from '../../lib/jobFilters.js'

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
const CAUSES = categories.map((category) => ({
  ...category,
  Icon: iconMap[category.icon],
  fill: deepenForWhiteText(category.dye),
}))

/**
 * The cause filter as a row of toggle chips, for the jobs listing and the NGO directory.
 * selected: the picked cause ids; onChange gets the new list ([] for all causes).
 */
export default function CauseChips({ selected, onChange, legend, allLabel }) {
  const legendId = useId()
  const chips = [{ id: '', label: allLabel, Icon: null }, ...CAUSES]

  return (
    <div>
      <p id={legendId} className={LEGEND}>
        {legend}
      </p>
      {/* One scrolling row on phones, wrapped rows from md up. */}
      <ul
        aria-labelledby={legendId}
        className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {chips.map((cause) => {
          const { Icon } = cause
          const pressed = cause.id ? selected.includes(cause.id) : selected.length === 0
          return (
            <li key={cause.id || 'all'} className="shrink-0">
              <button
                type="button"
                aria-pressed={pressed}
                onClick={() => onChange(cause.id ? toggleCause(selected, cause.id) : [])}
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
  )
}
