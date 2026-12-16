import ThreadLink from '../transitions/ThreadLink.jsx'
import StitchBorder from '../thread/StitchBorder.jsx'

const BASE =
  'group relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-3 font-semibold focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

const VARIANTS = {
  primary: 'thread-shine bg-accent text-indigo',
  secondary: 'text-fg transition-colors hover:text-accent-ink',
}

/**
 * A router link styled as a button.
 * primary: marigold fill with a "thread pull" shine on hover.
 * secondary: transparent with a stitched outline whose dashes run on hover and focus.
 */
export default function ButtonLink({ to, variant = 'primary', className = '', children, ...props }) {
  return (
    <ThreadLink to={to} className={`${BASE} ${VARIANTS[variant] ?? VARIANTS.primary} ${className}`} {...props}>
      {variant === 'secondary' && (
        <StitchBorder className="text-fg-muted transition-colors group-hover:text-accent group-focus-visible:text-accent" />
      )}
      {children}
    </ThreadLink>
  )
}
