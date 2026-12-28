import { sdgOf } from '../../lib/sdgs.js'

const SIZES = {
  sm: 'size-5 text-[0.625rem]',
  md: 'size-6 text-[0.6875rem]',
  lg: 'size-9 text-sm',
}

/**
 * A UN goal's number on a disc of the goal's colour, in white or deep indigo, whichever reads
 * better on it. Hidden from screen readers: whatever shows it also gives the goal's name in text.
 */
export default function SdgBadge({ id, size = 'sm', className = 'rounded-full' }) {
  const goal = sdgOf(id)
  if (!goal) return null
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center leading-none font-bold tabular-nums ${SIZES[size]} ${className}`}
      style={{ backgroundColor: goal.colour, color: goal.ink }}
    >
      {goal.id}
    </span>
  )
}
