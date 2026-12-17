import { FOCUS_RING } from '../forms/fieldStyles.js'
import ThreadLink from '../transitions/ThreadLink.jsx'

const STYLE = `rounded-sm font-semibold text-accent-ink underline decoration-1 underline-offset-4 hover:decoration-2 ${FOCUS_RING}`

/**
 * An underlined link inside a sentence, to another page of the site.
 * newTabLabel: opens the page in a new tab, and tells screen reader users so with this text
 * (used where leaving the page would lose a half-filled form).
 */
export default function TextLink({ to, newTabLabel, className = '', children, ...props }) {
  const newTab = newTabLabel ? { target: '_blank', rel: 'noopener' } : {}
  return (
    <ThreadLink to={to} className={`${STYLE} ${className}`} {...newTab} {...props}>
      {children}
      {newTabLabel && <span className="sr-only"> {newTabLabel}</span>}
    </ThreadLink>
  )
}
