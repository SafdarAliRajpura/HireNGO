import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { iconMap } from '../../data/iconMap.js'
import { impact } from '../../data/impact.js'
import { stats } from '../../data/stats.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import StatCounter from '../ui/StatCounter.jsx'

const METRICS = stats.map((stat) => ({
  ...stat,
  ...impact.metrics[stat.id],
  Icon: iconMap[stat.icon],
}))

// Cards land 0.15s apart, and each starts counting as it lands.
const CARD_STAGGER = 0.15
const cardList = {
  hidden: {},
  visible: { transition: { staggerChildren: CARD_STAGGER } },
}

/** Key impact numbers that count up once, each over a cloth that weaves as it grows. */
export default function ImpactMetrics() {
  const sectionRef = useRef(null)
  const reducedMotion = usePrefersReducedMotion()
  const [started, setStarted] = useState(false)
  const [countingCards, setCountingCards] = useState(0)

  // Start the first time the section is 35% visible, then stop watching.
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setStarted(true)
        observer.disconnect()
      },
      { threshold: 0.35 },
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!started) return undefined
    const timers = METRICS.map((_, index) =>
      window.setTimeout(
        () => setCountingCards((count) => Math.max(count, index + 1)),
        index * CARD_STAGGER * 1000,
      ),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [started])

  return (
    <section ref={sectionRef} aria-labelledby="impact-heading" className="bg-band py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div variants={stagger} {...reveal} className="mx-auto max-w-2xl text-center">
          <motion.p
            variants={fadeUp}
            className="text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase"
          >
            {impact.eyebrow}
          </motion.p>
          <motion.h2
            variants={fadeUp}
            id="impact-heading"
            data-thread-anchor=""
            className="mt-4 text-balance"
          >
            {impact.heading.lead} <em>{impact.heading.emphasis}</em> {impact.heading.trail}
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-4 text-fg-muted">
            {impact.subtext}
          </motion.p>
        </motion.div>

        <motion.ul
          variants={cardList}
          initial={reducedMotion ? false : 'hidden'}
          animate={started || reducedMotion ? 'visible' : 'hidden'}
          className="mt-12 grid gap-6 md:mt-16 md:grid-cols-3"
        >
          {METRICS.map((metric, index) => (
            <motion.li key={metric.id} variants={fadeUp}>
              <StatCounter
                value={metric.value}
                suffix={metric.suffix}
                label={metric.label}
                context={metric.context}
                icon={metric.Icon}
                dye={metric.dye}
                start={countingCards > index}
              />
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  )
}
