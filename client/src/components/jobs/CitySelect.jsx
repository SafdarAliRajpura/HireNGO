import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import useApi from '../../hooks/useApi.js'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * The city filter: "Any city", then the cities that have open roles (GET /api/v1/opportunities/cities).
 * A city from the URL that is not in the list (its roles may have closed) stays picked, so the
 * select always shows the filter in use. If the list cannot load, only that choice is offered.
 */
export default function CitySelect({ label, anyLabel, value, onChange }) {
  const selectId = useId()
  const { data } = useApi('/opportunities/cities')
  const cities = data?.cities ?? []
  const known = !value || cities.some((city) => city.toLowerCase() === value.toLowerCase())
  const options = known ? cities : [value, ...cities]

  return (
    <div>
      <label htmlFor={selectId} className="mb-2 block text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={options.find((city) => city.toLowerCase() === value.toLowerCase()) ?? ''}
          onChange={(event) => onChange(event.target.value)}
          className={`h-11 w-full appearance-none rounded-full border border-border bg-bg/70 pr-10 pl-4 text-sm font-semibold text-fg ${FOCUS_RING}`}
        >
          <option value="">{anyLabel}</option>
          {options.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-fg-muted" />
      </div>
    </div>
  )
}
