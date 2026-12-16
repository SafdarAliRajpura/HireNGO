import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react'
import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react'
import { milestones } from '../../data/milestones.js'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { ease } from '../../lib/motion.js'

const SPRING = { stiffness: 120, damping: 30 }
const KNOT_SPRING = { type: 'spring', stiffness: 320, damping: 18 }

// A gently wavering thread, stretched to the list's height (the stroke keeps its width).
// It is revealed from the top by a clip rectangle rather than a dash, because dashes on a
// stretched, non-scaling stroke do not line up with the path's length.
const THREAD = 'M10 0C16 60 4 140 10 200S16 340 10 400S4 540 10 600S16 740 10 800S4 940 10 1000'

/**
 * The HireNGO story as a thread that draws itself down the page as you scroll: down the
 * middle from md, along the left edge on phones. Each milestone hangs off it on alternating
 * sides with a knot that tightens (scale and glow) when the thread reaches it.
 * Reduced motion shows the whole thread with every knot tied.
 */
export default function StoryTimeline() {
  const listRef = useRef(null)
  const knotRefs = useRef([])
  const stopsRef = useRef([])
  const reducedMotion = usePrefersReducedMotion()
  const wide = useMediaQuery('(min-width: 768px)')
  const [reached, setReached] = useState(0)
  const clipId = `story-thread-${useId().replace(/:/g, '')}`

  // The drawn end sits at 70% of the screen height.
  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 70%', 'end 70%'] })
  const progress = useSpring(scrollYProgress, SPRING)
  const revealed = useTransform(progress, (p) => p * 1000)

  const update = useCallback((p) => {
    const stops = stopsRef.current
    let count = 0
    while (count < stops.length && stops[count] <= p + 0.005) count++
    setReached(count)
  }, [])
  useMotionValueEvent(progress, 'change', update)

  // Where each knot sits along the thread, as a share of the list's height.
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return undefined
    const measure = () => {
      const box = list.getBoundingClientRect()
      stopsRef.current = knotRefs.current.map((knot) => {
        if (!knot || !box.height) return 1
        const rect = knot.getBoundingClientRect()
        return (rect.top + rect.height / 2 - box.top) / box.height
      })
      update(progress.get())
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    return () => observer.disconnect()
  }, [update, progress])

  return (
    <div ref={listRef} className="relative">
      <svg
        viewBox="0 0 20 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        className="pointer-events-none absolute top-0 left-1 h-full w-5 md:left-1/2 md:-translate-x-1/2"
      >
        <path
          d={THREAD}
          fill="none"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          className="stroke-border"
        />
        {!reducedMotion && (
          <defs>
            <clipPath id={clipId}>
              <motion.rect x="0" y="0" width="20" height={revealed} />
            </clipPath>
          </defs>
        )}
        <path
          d={THREAD}
          fill="none"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
          className="stroke-accent"
          clipPath={reducedMotion ? undefined : `url(#${clipId})`}
        />
      </svg>

      <ol className="relative space-y-14 md:space-y-20">
        {milestones.map((milestone, index) => {
          const left = index % 2 === 0
          const tied = reducedMotion || index < reached
          return (
            <li key={milestone.id} className="relative pl-14 md:grid md:grid-cols-2 md:pl-0">
              {/* The knot: a loose loop that pulls tight and glows when the thread arrives. */}
              <span
                ref={(element) => {
                  knotRefs.current[index] = element
                }}
                aria-hidden="true"
                className="absolute top-7 left-1 grid size-5 -translate-y-1/2 place-items-center md:left-1/2 md:-translate-x-1/2"
              >
                <motion.span
                  className="absolute inset-0 rounded-full border-2 border-accent/60 bg-bg"
                  initial={false}
                  animate={{ scale: tied ? 0.6 : 1, opacity: tied ? 0 : 1 }}
                  transition={KNOT_SPRING}
                />
                <motion.span
                  className={`relative size-3.5 rounded-full bg-accent transition-shadow duration-500 ${tied ? 'shadow-knot' : ''}`}
                  initial={false}
                  animate={{ scale: tied ? 1 : 0.35 }}
                  transition={KNOT_SPRING}
                />
              </span>

              <motion.div
                className={left ? 'md:pr-16 md:text-right' : 'md:col-start-2 md:pl-16'}
                initial={{ opacity: 0, x: wide ? (left ? -40 : 40) : 32 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.7, ease }}
              >
                <p className="type-display text-5xl leading-none text-accent-ink italic [font-variation-settings:'SOFT'_50,'WONK'_1] md:text-6xl">
                  {milestone.year}
                </p>
                <h3 className="mt-3 text-2xl">{milestone.title}</h3>
                <p className="mt-2 text-fg-muted">{milestone.body}</p>
              </motion.div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
