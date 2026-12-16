const SIZES = {
  sm: 'size-2',
  md: 'size-3',
  lg: 'size-4',
}

const PULSES = {
  loop: 'motion-safe:animate-knot-pulse',
  once: 'motion-safe:animate-knot-pulse-once', // remount the knot (new key) to pulse again
}

/**
 * A small glowing marigold knot with a soft pulse (the pulse is dropped for reduced motion).
 * pulse: 'loop' (default) keeps pulsing; 'once' pulses a single time when it appears.
 */
export default function Knot({ size = 'md', pulse = 'loop', className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 ${SIZES[size] ?? SIZES.md} ${className}`}
    >
      <span className={`absolute inset-0 rounded-full bg-accent motion-reduce:hidden ${PULSES[pulse] ?? PULSES.loop}`} />
      <span className="relative inline-flex size-full rounded-full bg-accent shadow-knot" />
    </span>
  )
}
