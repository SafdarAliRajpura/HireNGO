import { Link } from 'react-router'
import { orgOpportunities } from '../../data/orgOpportunities.js'
import { ROLE_FILTERS, rolesSearch } from '../../lib/orgOpportunities.js'

const copy = orgOpportunities
const PILL =
  'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none motion-reduce:transition-none'

/**
 * The filters (every role, then one for each status) as pill links with how many roles each
 * holds. The one showing is marigold and marked with aria-current. They wrap onto a second line
 * on phones, so none is hidden off the edge. counts may be null while the first page loads.
 */
export default function RoleFilters({ base, current, counts }) {
  return (
    <nav aria-label={copy.filtersLabel} className="mt-8">
      <ul className="flex flex-wrap gap-2">
        {ROLE_FILTERS.map((status) => {
          const active = status === current
          return (
            <li key={status}>
              <Link
                to={`${base}${rolesSearch({ status })}`}
                aria-current={active ? 'page' : undefined}
                className={`${PILL} ${active ? 'border-accent bg-accent text-indigo' : 'border-border bg-surface text-fg hover:border-accent hover:text-accent-ink'}`}
              >
                {copy.filters[status]}
                {counts && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${active ? 'bg-indigo/15 text-indigo' : 'bg-fg/5 text-fg-muted'}`}
                  >
                    {counts[status]}
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
