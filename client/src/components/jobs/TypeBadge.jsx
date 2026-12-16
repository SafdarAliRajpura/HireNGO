import { jobTypes } from '../../data/jobOptions.js'

const LOOKS = {
  job: 'bg-accent/15 text-accent-ink',
  volunteer: 'bg-leaf/15 text-leaf',
}

/** "Paid" in marigold or "Volunteer" in leaf green. */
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
