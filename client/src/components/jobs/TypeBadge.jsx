import { jobTypes } from '../../data/jobOptions.js'

const LOOKS = {
  job: 'bg-accent/15 text-accent-ink',
  volunteer: 'bg-leaf/15 text-leaf',
  internship: 'bg-fg/10 text-fg',
  fellowship: 'text-fg ring-1 ring-accent ring-inset',
}

/** "Paid" in marigold, "Volunteer" in leaf green, "Internship" in the text colour or "Fellowship" ringed in marigold. */
export default function TypeBadge({ type, className = '' }) {
  const option = jobTypes.find((item) => item.id === type)
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold tracking-wide ${LOOKS[type] ?? LOOKS.job} ${className}`}
    >
      {option?.tag ?? type}
    </span>
  )
}
