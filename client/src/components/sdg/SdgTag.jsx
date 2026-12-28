import { sdgCopy } from '../../data/sdgs.js'
import { sdgOf } from '../../lib/sdgs.js'
import SdgBadge from './SdgBadge.jsx'

const SIZES = {
  sm: { chip: 'gap-1.5 py-1 pr-2.5 pl-1 text-xs', badge: 'sm' },
  md: { chip: 'gap-2 py-1 pr-3.5 pl-1 text-sm', badge: 'md' },
}

/** A pill naming a UN goal, with its number on a disc of its colour, as the cause tags look. */
export default function SdgTag({ id, size = 'sm', className = '' }) {
  const goal = sdgOf(id)
  if (!goal) return null
  const look = SIZES[size]
  return (
    <span
      title={sdgCopy.fullName(goal)}
      className={`inline-flex items-center rounded-full border border-border bg-bg/60 font-semibold text-fg ${look.chip} ${className}`}
    >
      <SdgBadge id={goal.id} size={look.badge} />
      <span>
        <span className="sr-only">{sdgCopy.spokenPrefix(goal)} </span>
        {goal.name}
      </span>
    </span>
  )
}
