import { Link } from 'react-router'
import { adminVerifications } from '../../data/adminVerifications.js'
import { REVIEW_QUEUES, queueSearch } from '../../lib/adminVerifications.js'

const copy = adminVerifications.queue
const COLUMNS = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' }

/**
 * A review's queues as links with their sizes: by default the three verification queues
 * (waiting, verified, not approved); another review passes its own queues, labels, name and
 * searchOf(queue) for each link's search part. The open one is marked with aria-current and a
 * marigold thread under it. On phones the queues share the width, each label above its count,
 * so none is hidden off the edge. counts may be null while loading.
 */
export default function QueueTabs({
  base,
  current,
  counts,
  queues = REVIEW_QUEUES,
  labels = copy.tabs,
  label = copy.tabsLabel,
  searchOf = (status) => queueSearch({ status }),
}) {
  return (
    <nav aria-label={label} className="mt-8 border-b border-border">
      <ul className={`-mb-px grid ${COLUMNS[queues.length] ?? 'grid-cols-3'} sm:flex sm:gap-1`}>
        {queues.map((status) => {
          const active = status === current
          return (
            <li key={status} className="flex min-w-0">
              <Link
                to={`${base}${searchOf(status)}`}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-t-xl border-b-2 px-2 py-2 text-center text-sm sm:w-auto sm:flex-row sm:gap-2 sm:px-4 sm:py-0 font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none motion-reduce:transition-none ${active ? 'border-accent text-fg' : 'border-transparent text-fg-muted hover:border-border hover:text-fg'}`}
              >
                {labels[status]}
                {counts && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${active ? 'bg-accent text-indigo' : 'bg-fg/5 text-fg-muted'}`}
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
