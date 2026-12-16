import { iconMap } from '../../data/iconMap.js'
import { journeySection } from '../../data/journey.js'

/** One journey step's eyebrow ("Step 01" with its icon), title and body. */
export default function JourneyStepCopy({ step, className = '' }) {
  const Icon = iconMap[step.icon]

  return (
    <div className={className}>
      <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
        {Icon && <Icon className="size-4" strokeWidth={2.25} />}
        {journeySection.stepLabel} {step.eyebrow}
      </p>
      <h3 className="mt-2 text-2xl sm:text-3xl lg:mt-3 lg:text-4xl">{step.title}</h3>
      <p className="mt-2 text-fg-muted lg:mt-4 lg:text-lg">{step.body}</p>
    </div>
  )
}
