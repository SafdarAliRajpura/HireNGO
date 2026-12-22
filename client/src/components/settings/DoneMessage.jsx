import { CircleCheck } from 'lucide-react'

/**
 * A live region that says an action went through, such as "Your name is saved." It stays on
 * the page while empty, so screen readers announce the message when it appears.
 */
export default function DoneMessage({ children, className = '' }) {
  return (
    <p role="status" className={`text-sm font-semibold text-leaf ${className}`}>
      {children && (
        <span className="flex items-start gap-2">
          <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {children}
        </span>
      )}
    </p>
  )
}
