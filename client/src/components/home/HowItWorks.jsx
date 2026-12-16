import { motion } from 'motion/react'
import { useState } from 'react'
import { journeySection } from '../../data/journey.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import { supportsWebGL } from '../../three/webgl.js'
import JourneyList from './JourneyList.jsx'
import JourneyPinned from './JourneyPinned.jsx'

/**
 * "How it works": one marigold thread through four steps. With motion and WebGL it is a
 * pinned, scroll-driven 3D journey; otherwise a plain list of cards joined by a thread.
 */
export default function HowItWorks() {
  const reducedMotion = usePrefersReducedMotion()
  const [webgl] = useState(supportsWebGL)
  const pinned = webgl && !reducedMotion

  return (
    <section id="how-it-works" aria-labelledby="how-heading">
      <motion.header
        variants={stagger}
        {...reveal}
        className="mx-auto max-w-2xl px-4 pt-20 text-center sm:px-6 md:pt-28 lg:px-8"
      >
        <motion.p
          variants={fadeUp}
          className="text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase"
        >
          {journeySection.eyebrow}
        </motion.p>
        <motion.h2 variants={fadeUp} id="how-heading" data-thread-anchor="" className="mt-4 text-balance">
          {journeySection.heading.lead} <em>{journeySection.heading.emphasis}</em>
        </motion.h2>
      </motion.header>

      {pinned ? <JourneyPinned /> : <JourneyList />}
    </section>
  )
}
