import { motion } from 'motion/react'
import { journey } from '../../data/journey.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { ease, fadeUp, reveal, stagger } from '../../lib/motion.js'
import JourneyStepCopy from './JourneyStepCopy.jsx'
import StationGlyph from './StationGlyph.jsx'

// A gently wavering thread, stretched to the list's height (the stroke keeps its width).
const THREAD = 'M10 0C16 80 4 170 10 250S16 420 10 500S4 670 10 750S16 920 10 1000'

/**
 * The plain version of "How it works", for reduced motion or when WebGL is missing:
 * the four steps as cards, each with a small drawing of its station, joined by one thread.
 */
export default function JourneyList() {
  const reducedMotion = usePrefersReducedMotion()
  const draw = reducedMotion
    ? {}
    : {
        initial: { pathLength: 0 },
        whileInView: { pathLength: 1 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 1.6, ease },
      }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 md:pb-28 lg:px-8">
      <div className="relative mt-12 md:mt-16">
        <svg
          viewBox="0 0 20 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
          className="absolute top-12 left-[50px] h-[calc(100%-6rem)] w-5 sm:left-[62px]"
        >
          <motion.path
            d={THREAD}
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-accent"
            {...draw}
          />
        </svg>

        <motion.ol variants={stagger} {...reveal} className="relative space-y-6 md:space-y-8">
          {journey.map((step, index) => (
            <motion.li key={step.id} variants={fadeUp}>
              <article className="flex items-start gap-5 rounded-3xl border border-border bg-surface p-5 shadow-soft sm:gap-6 sm:p-6">
                <div className="grid size-20 shrink-0 place-items-center rounded-2xl bg-bg sm:size-24">
                  <StationGlyph index={index} className="size-16 sm:size-20" />
                </div>
                <JourneyStepCopy step={step} className="min-w-0 pt-1" />
              </article>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </div>
  )
}
