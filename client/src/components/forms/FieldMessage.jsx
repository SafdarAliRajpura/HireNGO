import { CircleAlert } from 'lucide-react'
import { forms } from '../../data/forms.js'

/**
 * A field's hint (muted) or error (madder, with an icon and a hidden "Error:" for screen
 * readers, so it never relies on colour alone). Renders nothing without children.
 */
export default function FieldMessage({ id, kind = 'hint', children }) {
  if (!children) return null
  if (kind === 'hint') {
    return (
      <p id={id} className="mt-1 text-sm text-fg-muted">
        {children}
      </p>
    )
  }
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm font-semibold text-madder">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        <span className="sr-only">{forms.errorPrefix} </span>
        {children}
      </span>
    </p>
  )
}
