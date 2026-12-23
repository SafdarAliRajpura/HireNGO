import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import useApi from '../../hooks/useApi.js'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * A place filter, the state or the city: "Any …", then the places that have open roles, read from
 * path (GET /api/v1/opportunities/states, or /cities with an optional ?state=) under listKey
 * ('states' or 'cities'). A place from the URL that is not in the list (its roles may have closed)
 * stays picked, so the select always shows the filter in use. If the list cannot load, only that
 * choice is offered.
 */
export default function PlaceSelect({ label, anyLabel, value, onChange, path, listKey }) {
  const selectId = useId()
  const { data } = useApi(path)
  const places = data?.[listKey] ?? []
  const known = !value || places.some((place) => place.toLowerCase() === value.toLowerCase())
  const options = known ? places : [value, ...places]

  return (
    <div>
      <label htmlFor={selectId} className="mb-2 block text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={options.find((place) => place.toLowerCase() === value.toLowerCase()) ?? ''}
          onChange={(event) => onChange(event.target.value)}
          className={`h-11 w-full appearance-none rounded-full border border-border bg-bg/70 pr-10 pl-4 text-sm font-semibold text-fg ${FOCUS_RING}`}
        >
          <option value="">{anyLabel}</option>
          {options.map((place) => (
            <option key={place} value={place}>
              {place}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-fg-muted" />
      </div>
    </div>
  )
}
