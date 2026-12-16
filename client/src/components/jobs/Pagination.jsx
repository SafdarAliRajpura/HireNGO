import { ChevronLeft, ChevronRight } from 'lucide-react'
import { pages as pageCopy } from '../../data/pages.js'

const copy = pageCopy.jobs.pagination
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'
const BUTTON = `grid size-10 place-items-center rounded-full text-sm font-semibold transition-colors motion-reduce:transition-none ${FOCUS_RING}`

/** Page numbers to show: all of them up to 7, otherwise the ends, the current page and its neighbours. */
function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set([1, total, current - 1, current, current + 1])
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)
  return sorted.flatMap((page, i) => (i > 0 && page - sorted[i - 1] > 1 ? ['gap', page] : [page]))
}

/** Previous, numbered and next page buttons. The current page is a knot-filled marigold circle. */
export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null

  return (
    <nav aria-label={copy.label} className="mt-12 flex items-center justify-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label={copy.previous}
        className={`${BUTTON} text-fg hover:bg-fg/5 disabled:pointer-events-none disabled:opacity-35`}
      >
        <ChevronLeft className="size-5" />
      </button>
      <ul className="flex items-center gap-1.5">
        {pageList(page, pages).map((item, i) =>
          item === 'gap' ? (
            <li key={`gap-${i}`} aria-hidden="true" className="px-1 text-fg-muted">
              …
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                onClick={() => onChange(item)}
                aria-label={copy.page(item)}
                aria-current={item === page ? 'page' : undefined}
                className={`${BUTTON} ${item === page ? 'bg-accent text-indigo shadow-knot' : 'text-fg hover:bg-fg/5'}`}
              >
                {item}
              </button>
            </li>
          ),
        )}
      </ul>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        aria-label={copy.next}
        className={`${BUTTON} text-fg hover:bg-fg/5 disabled:pointer-events-none disabled:opacity-35`}
      >
        <ChevronRight className="size-5" />
      </button>
    </nav>
  )
}
