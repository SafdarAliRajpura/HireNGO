import { LoaderCircle } from 'lucide-react'
import StitchBorder from '../thread/StitchBorder.jsx'
import { FOCUS_RING } from './fieldStyles.js'

const BASE = `group relative inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-wait motion-reduce:transition-none ${FOCUS_RING}`

const VARIANTS = {
  // Marigold fill with the "thread pull" shine on hover.
  primary: 'thread-shine bg-accent text-indigo',
  // Transparent with a stitched outline whose dashes run on hover and focus.
  secondary: 'text-fg hover:text-accent-ink',
  // No outline, for less important actions beside others.
  quiet: 'text-fg-muted hover:bg-surface hover:text-fg',
}

/**
 * A <button> in the house style. type defaults to "button"; pass type="submit" in forms.
 * loading shows a spinner and `loadingLabel` (when given), marks the button aria-disabled
 * and swallows clicks, so a form cannot be sent twice; it stays focusable meanwhile.
 * icon: a Lucide component shown before the label.
 */
export default function Button({
  type = 'button',
  variant = 'primary',
  loading = false,
  loadingLabel,
  icon: Icon,
  className = '',
  onClick,
  children,
  ...props
}) {
  const handleClick = (event) => {
    if (loading) {
      event.preventDefault()
      return
    }
    onClick?.(event)
  }

  return (
    <button
      type={type}
      onClick={handleClick}
      aria-disabled={loading || undefined}
      className={`${BASE} ${VARIANTS[variant] ?? VARIANTS.primary} ${className}`}
      {...props}
    >
      {variant === 'secondary' && (
        <StitchBorder className="text-fg-muted transition-colors group-hover:text-accent group-focus-visible:text-accent" />
      )}
      {loading ? (
        <LoaderCircle aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-spin" />
      ) : (
        Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />
      )}
      {loading && loadingLabel ? loadingLabel : children}
    </button>
  )
}
