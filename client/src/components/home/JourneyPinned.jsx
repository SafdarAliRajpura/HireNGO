import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { useCallback, useRef, useState } from 'react'
import { journey } from '../../data/journey.js'
import useScrollTo from '../../hooks/useScrollTo.js'
import { ease } from '../../lib/motion.js'
import { STATION_COUNT, stationAt, stationTarget } from '../../three/journeyStations.js'
import JourneyCanvas from './JourneyCanvas.jsx'
import JourneyRail from './JourneyRail.jsx'
import JourneyStepCopy from './JourneyStepCopy.jsx'

const SPRING = { stiffness: 140, damping: 30, mass: 0.35, restDelta: 0.0005 }
const SWAP = { duration: 0.25, ease }

// The rail's thread reaches knot i as station i begins, and the last knot at p = 3/4.
const toRailFill = (p) => Math.min(1, (p * STATION_COUNT) / (STATION_COUNT - 1))

/**
 * The pinned "How it works" journey: a 400vh track with a sticky stage. Scroll progress
 * through the track (smoothed with a spring) drives the 3D scene, the copy and the rail.
 */
export default function JourneyPinned() {
  const trackRef = useRef(null)
  const progressRef = useRef(0)
  const [current, setCurrent] = useState(0)
  const scrollTo = useScrollTo()

  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] })
  const progress = useSpring(scrollYProgress, SPRING)
  const railFill = useTransform(progress, toRailFill)

  // The scene reads progress from a ref every frame; React only hears about station changes.
  useMotionValueEvent(progress, 'change', (value) => {
    progressRef.current = value
    setCurrent(stationAt(value))
  })
  const getProgress = useCallback(() => progressRef.current, [])

  const goTo = useCallback(
    (index) => {
      const track = trackRef.current
      if (!track) return
      const top = track.getBoundingClientRect().top + window.scrollY
      const distance = track.offsetHeight - window.innerHeight
      scrollTo(top + stationTarget(index) * distance)
    },
    [scrollTo],
  )

  const step = journey[current]

  return (
    // data-thread-skip: the page's scroll thread stops at the heading and skips this stage.
    <div ref={trackRef} data-thread-skip="" className="relative h-[400vh]">
      {/* All four steps for screen readers; the animated panel below is visual only. */}
      <ol className="sr-only">
        {journey.map((item) => (
          <li key={item.id}>
            <JourneyStepCopy step={item} />
          </li>
        ))}
      </ol>

      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <JourneyCanvas
          getProgress={getProgress}
          className="absolute inset-0 opacity-45 lg:left-[40%] lg:opacity-100"
        />

        <div className="relative mx-auto flex h-full max-w-7xl items-end px-4 pb-6 sm:px-6 sm:pb-10 lg:items-center lg:px-8 lg:pb-0">
          <div className="flex w-full gap-4 rounded-3xl border border-border bg-surface/90 p-5 shadow-lift backdrop-blur-md sm:gap-6 sm:p-6 lg:w-[40%] lg:gap-8 lg:border-0 lg:bg-transparent lg:p-0 lg:pr-10 lg:shadow-none lg:backdrop-blur-none">
            <JourneyRail
              steps={journey}
              current={current}
              fill={railFill}
              onSelect={goTo}
              className="min-h-40 lg:min-h-72"
            />

            {/* Every step sits invisibly in the same cell, so the panel keeps the tallest height. */}
            <div aria-hidden="true" className="grid min-w-0 flex-1 items-center">
              {journey.map((item) => (
                <JourneyStepCopy key={item.id} step={item} className="invisible [grid-area:1/1]" />
              ))}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={SWAP}
                  className="[grid-area:1/1]"
                >
                  <JourneyStepCopy step={step} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
