import { sdgCopy } from '../../data/sdgs.js'
import { sdgOf, sortSdgs } from '../../lib/sdgs.js'
import SdgBadge from './SdgBadge.jsx'

/**
 * A card's UN goals, small: "UN goals" and each goal's numbered disc. Screen readers hear each
 * goal's full name. Renders nothing without goals.
 */
export default function SdgBadges({ ids, className = '' }) {
  const goals = sortSdgs(ids ?? []).map(sdgOf)
  if (goals.length === 0) return null

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`}>
      <span className="text-xs font-semibold text-fg-muted">{sdgCopy.listLabel}</span>
      <ul className="flex flex-wrap gap-1">
        {goals.map((goal) => (
          <li key={goal.id} title={sdgCopy.fullName(goal)} className="inline-flex">
            <SdgBadge id={goal.id} size="md" />
            <span className="sr-only">{sdgCopy.fullName(goal)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
