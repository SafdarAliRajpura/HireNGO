import { GraduationCap } from 'lucide-react'

/** Courses, latest first: what was studied, where and the year it ended. items: the profile's education. */
export default function EducationList({ items, compact = false }) {
  return (
    <ul className="space-y-4">
      {items.map((item, index) => (
        <li key={`${item.institution}-${item.qualification}-${index}`} className="flex items-start gap-3">
          <GraduationCap className="mt-0.5 size-5 shrink-0 text-accent-ink" />
          <span className="min-w-0">
            <span className={`block font-semibold break-words text-fg ${compact ? 'text-sm' : ''}`}>{item.qualification}</span>
            <span className={`block break-words text-fg-muted ${compact ? 'text-sm' : ''}`}>
              {[item.institution, item.year].filter(Boolean).join(' · ')}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}
