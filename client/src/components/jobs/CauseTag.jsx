import { causeOf } from '../../lib/jobFormat.js'

/** A small pill naming a cause, with a dot of its dye colour. */
export default function CauseTag({ category, className = '' }) {
  const cause = causeOf(category)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-bg/60 px-2.5 py-1 text-xs font-semibold text-fg ${className}`}
    >
      <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: cause.dye }} />
      {cause.label}
    </span>
  )
}
