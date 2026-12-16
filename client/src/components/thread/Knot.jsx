const SIZES = {
  sm: 'size-2',
  md: 'size-3',
  lg: 'size-4',
}

/** A small glowing marigold knot with a soft pulse (the pulse is dropped for reduced motion). */
export default function Knot({ size = 'md', className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 ${SIZES[size] ?? SIZES.md} ${className}`}
    >
      <span className="absolute inset-0 rounded-full bg-accent motion-safe:animate-knot-pulse motion-reduce:hidden" />
      <span className="relative inline-flex size-full rounded-full bg-accent shadow-knot" />
    </span>
  )
}
