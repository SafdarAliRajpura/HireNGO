import { periodText } from '../../lib/talentProfileEditor.js'

/**
 * Roles as a thread: a marigold line down the side with a knot at each role, newest first.
 * The current role's knot is filled; past ones are hollow. items: the profile's experience.
 */
export default function ExperienceList({ items, compact = false }) {
  return (
    <ol className="relative">
      {items.map((item, index) => (
        <li key={`${item.start}-${item.title}-${index}`} className={`relative pl-7 ${index < items.length - 1 ? 'pb-5' : ''}`}>
          {index < items.length - 1 && (
            <span aria-hidden="true" className="absolute top-3 bottom-0 left-[5px] w-0.5 rounded-full bg-accent/45" />
          )}
          <span
            aria-hidden="true"
            className={`absolute top-1.5 left-0 size-3 rounded-full border-2 border-accent ${item.current ? 'bg-accent shadow-knot' : 'bg-surface'}`}
          />
          <p className={`font-semibold break-words text-fg ${compact ? 'text-sm' : ''}`}>{item.title}</p>
          <p className={`break-words text-fg ${compact ? 'text-sm' : ''}`}>{item.organization}</p>
          <p className="mt-0.5 text-sm text-fg-muted">{periodText(item)}</p>
          {item.summary && (
            <p className={`mt-2 leading-relaxed break-words whitespace-pre-line text-fg ${compact ? 'text-sm' : 'text-[0.9375rem]'}`}>
              {item.summary}
            </p>
          )}
        </li>
      ))}
    </ol>
  )
}
