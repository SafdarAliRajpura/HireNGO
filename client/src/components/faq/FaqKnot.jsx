const LOOK = {
  loose: 'border-fg-muted/45 bg-surface group-hover:scale-110 group-hover:border-accent',
  tied: 'border-accent bg-accent group-hover:scale-110',
  open: 'scale-125 border-accent bg-accent shadow-knot',
}

/**
 * The knot that threads a question onto the FAQ's thread. It starts loose (a ring), ties itself
 * when the question opens (glowing, with one soft pulse) and stays tied once read. It only
 * decorates: the button's aria-expanded already says whether the question is open.
 */
export default function FaqKnot({ state = 'loose', className = '' }) {
  return (
    <span aria-hidden="true" className={`relative grid size-3 shrink-0 ${className}`}>
      {state === 'open' && (
        <span className="absolute inset-0 rounded-full bg-accent motion-safe:animate-knot-pulse-once motion-reduce:hidden" />
      )}
      <span
        className={`relative size-full rounded-full border-2 transition duration-300 ease-thread motion-reduce:transition-none ${LOOK[state] ?? LOOK.loose}`}
      />
    </span>
  )
}
