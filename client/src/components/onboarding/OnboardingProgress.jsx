import Knot from '../thread/Knot.jsx'
import StitchLine from '../thread/StitchLine.jsx'

/**
 * The thread along the top of onboarding: a knot for each step on a stitched line, with the
 * marigold thread pulled through to the current one. Decorative, so screen readers skip it;
 * the page says "Step 2 of 4" in words. The pull is instant under reduced motion.
 */
export default function OnboardingProgress({ steps, current }) {
  const columns = { gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }
  // The line runs from the middle of the first column to the middle of the last.
  const edge = `${50 / steps.length}%`
  const pulled = steps.length > 1 ? current / (steps.length - 1) : 1

  return (
    <div aria-hidden="true" className="select-none">
      <div className="relative grid h-6 items-center" style={columns}>
        <div className="absolute top-1/2 -translate-y-1/2" style={{ left: edge, right: edge }}>
          <StitchLine className="text-border" />
          <span
            className="absolute inset-x-0 top-1/2 h-0.5 origin-left -translate-y-1/2 rounded-full bg-accent shadow-knot transition-transform duration-700 ease-thread motion-reduce:transition-none"
            style={{ transform: `scaleX(${pulled})` }}
          />
        </div>
        {steps.map((step, index) => (
          <span key={step.id} className="relative flex justify-center">
            {index === current ? (
              <Knot key={current} size="lg" pulse="once" />
            ) : (
              <span
                className={`size-3 rounded-full ${index < current ? 'bg-accent' : 'border-2 border-border bg-bg'}`}
              />
            )}
          </span>
        ))}
      </div>
      <ol className="mt-2 grid text-center text-xs" style={columns}>
        {steps.map((step, index) => (
          <li
            key={step.id}
            className={`truncate px-0.5 sm:px-1 ${index === current ? 'font-semibold text-fg' : 'text-fg-muted'}`}
          >
            {step.label}
          </li>
        ))}
      </ol>
    </div>
  )
}
