import { motion } from 'motion/react'
import { journeySection } from '../../data/journey.js'
import Knot from '../thread/Knot.jsx'

/**
 * The vertical rail beside the journey copy: one knot per step on a thread that fills with
 * marigold as you scroll. Finished knots are filled, the current one pulses, and each knot
 * is a button that jumps to its step.
 *
 * fill: a motion value from 0 to 1 (how much of the thread is filled).
 */
export default function JourneyRail({ steps, current, fill, onSelect, className = '' }) {
  return (
    <nav aria-label={journeySection.railLabel} className={`relative shrink-0 ${className}`}>
      <span aria-hidden="true" className="absolute inset-y-4.5 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-border" />
      <motion.span
        aria-hidden="true"
        style={{ scaleY: fill }}
        className="absolute inset-y-4.5 left-1/2 w-0.5 origin-top -translate-x-1/2 rounded-full bg-accent"
      />
      <ol className="relative flex h-full flex-col justify-between">
        {steps.map((step, index) => {
          const isCurrent = index === current
          const isDone = index < current
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-label={`${journeySection.goToStep} ${index + 1}: ${step.title}`}
                aria-current={isCurrent ? 'step' : undefined}
                className="group grid size-9 cursor-pointer place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
              >
                {isCurrent ? (
                  <Knot size="lg" />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`size-3 rounded-full transition-[background-color,border-color,scale] duration-300 ease-thread group-hover:scale-125 ${
                      isDone ? 'bg-accent' : 'border-2 border-fg-muted/60 bg-surface'
                    }`}
                  />
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
