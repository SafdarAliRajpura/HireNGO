import { animate, motion, useMotionValue } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import Knot from '../thread/Knot.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'
import LoaderProgress from './LoaderProgress.jsx'
import LoaderThreads from './LoaderThreads.jsx'
import LoaderWordmark from './LoaderWordmark.jsx'
import LoomMark from './LoomMark.jsx'
import { LOADER_SESSION_KEY, loaderGate } from './loaderGate.js'

const EASE = [0.65, 0, 0.35, 1]
const ROW_EASING = 'cubic-bezier(0.65, 0, 0.35, 1)'

// Seconds: when the mark starts drawing, when the knot sinks into its weft, when the
// wordmark and progress appear, and the shortest time on screen before the cloth unweaves.
const TIMING = {
  full: { mark: 0.62, knotOut: 1.1, words: 1.05, progress: 0.35, minimum: 1.75 },
  quick: { mark: 0.05, knotOut: 0.5, minimum: 0.85 },
}
// A hard stop: the loader starts to leave by then, whatever is still loading.
const MAX_MS = 4500

// Leaving: the content lifts away, then the screen comes apart as weft rows, pulled out
// alternately left and right from the top down, each trailing a marigold thread.
const ROWS = Array.from({ length: 10 }, (_, index) => index)
const CONTENT_OUT = 0.3
const ROW_MS = 620
const ROW_DELAY_MS = 150
const ROW_STAGGER_MS = 38

/** Resolves once the fonts are ready and the page has finished loading. */
function whenLoaded() {
  const fonts = document.fonts?.ready ?? Promise.resolve()
  const page =
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }))
  return Promise.all([fonts, page])
}

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

/**
 * The loading screen, always in night colours. It continues the first frame index.html
 * shows before the app runs (a knot glowing in the middle):
 * - full (first visit of a session, about 2s plus the exit): threads spiral in and the knot
 *   pulls them in, the logo mark draws itself, the wordmark rises and a progress thread
 *   fills as the fonts and page finish loading;
 * - quick (later loads, about 0.9s plus the exit): the knot and the mark only.
 * Then the content lifts away and the screen unweaves row by row to reveal the page, which
 * has rendered underneath all along. Pages wait for loaderGate before their entrances.
 * Never shown for reduced motion or a back/forward visit (see index.html).
 */
export default function LoomLoader() {
  const [variant] = useState(() => loaderGate.getVariant())
  // weaving -> leaving -> done
  const [phase, setPhase] = useState(() => (variant ? 'weaving' : 'done'))
  const rowsRef = useRef([])
  const progress = useMotionValue(0)

  // Weaving: hold for the minimum time and until everything has loaded (MAX_MS at most).
  useEffect(() => {
    if (!variant) return undefined
    try {
      window.sessionStorage.setItem(LOADER_SESSION_KEY, '1')
    } catch {
      // storage blocked: the next load shows the full loader again
    }

    const { minimum } = TIMING[variant]
    let cancelled = false
    // Creeps toward 90% while waiting; the last 10% lands when loading is done.
    const crawl = animate(progress, 0.9, { duration: minimum, ease: [0.2, 0.6, 0.35, 1] })
    let finish = null
    Promise.race([Promise.all([whenLoaded(), wait(minimum * 1000)]), wait(MAX_MS)]).then(() => {
      if (cancelled) return
      crawl.stop()
      finish = animate(progress, 1, { duration: 0.25, ease: 'easeOut' })
      finish.then(() => {
        if (!cancelled) setPhase('leaving')
      })
    })

    // Back from the back/forward cache: the page is already there.
    const handlePageShow = (event) => {
      if (!event.persisted) return
      loaderGate.finish()
      setPhase('done')
    }
    window.addEventListener('pageshow', handlePageShow)

    return () => {
      cancelled = true
      crawl.stop()
      finish?.stop()
      window.removeEventListener('pageshow', handlePageShow)
    }
  }, [variant, progress])

  // The page underneath stays put until it is revealed (touch is held by touch-action: none).
  useEffect(() => {
    if (phase !== 'weaving') return undefined
    const blockWheel = (event) => {
      event.preventDefault()
      event.stopPropagation()
    }
    window.addEventListener('wheel', blockWheel, { capture: true, passive: false })
    return () => window.removeEventListener('wheel', blockWheel, { capture: true })
  }, [phase])

  // Leaving: let the page start its entrance, then pull the rows out.
  useEffect(() => {
    if (phase !== 'leaving') return undefined
    loaderGate.finish()
    const animations = rowsRef.current.filter(Boolean).map((row, index) => {
      const direction = index % 2 === 0 ? -1 : 1
      return row.animate(
        [
          { transform: 'translateX(0)' },
          // Far enough to carry the trailing thread (3rem wide) off screen too.
          { transform: `translateX(calc(${direction * 100}% + ${direction * 4}rem))` },
        ],
        {
          duration: ROW_MS,
          delay: ROW_DELAY_MS + index * ROW_STAGGER_MS,
          easing: ROW_EASING,
          fill: 'forwards',
        },
      )
    })
    let cancelled = false
    Promise.all(animations.map((animation) => animation.finished))
      .then(() => {
        if (!cancelled) setPhase('done')
      })
      .catch(() => {})
    return () => {
      cancelled = true
      animations.forEach((animation) => animation.cancel())
    }
  }, [phase])

  if (phase === 'done') return null

  const timing = TIMING[variant]
  const leaving = phase === 'leaving'

  return (
    <div
      aria-hidden="true"
      data-theme="dark"
      className={`fixed inset-0 z-[105] touch-none overflow-hidden text-fg ${leaving ? 'pointer-events-none' : ''}`}
    >
      {ROWS.map((index) => (
        <div
          key={index}
          ref={(row) => {
            rowsRef.current[index] = row
          }}
          className="absolute inset-x-0 bg-bg"
          // Each row overlaps the next by 1px, so no seams show while they are still.
          style={{ top: `${(index * 100) / ROWS.length}%`, height: `calc(${100 / ROWS.length}% + 1px)` }}
        >
          {/* The thread trailing the row: a marigold line with its glow fading out behind it,
              wholly outside the row, so it only comes into view once the row moves. */}
          <span
            className={`absolute inset-y-0 w-12 border-accent from-accent/20 to-transparent ${
              index % 2 === 0 ? 'left-full border-l-2 bg-linear-to-r' : 'right-full border-r-2 bg-linear-to-l'
            }`}
          />
        </div>
      ))}

      <motion.div
        className="absolute inset-0"
        animate={leaving ? { opacity: 0, y: -14 } : { opacity: 1, y: 0 }}
        transition={{ duration: CONTENT_OUT, ease: EASE }}
      >
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          <WovenPattern color="var(--fg)" opacity={0.035} />
        </motion.div>

        {variant === 'full' && <LoaderThreads />}

        {/* Centred exactly where index.html's first frame put its knot. */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <LoomMark delay={timing.mark} className="size-24 sm:size-28" />
          <motion.span
            className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2"
            initial={{ scale: 1, opacity: 1 }}
            animate={{ scale: 0, opacity: 0 }}
            transition={{ delay: timing.knotOut, duration: 0.3, ease: EASE }}
          >
            <Knot size="lg" />
          </motion.span>
        </div>

        {variant === 'full' && (
          <div className="absolute inset-x-0 top-[calc(50%+4rem)] flex flex-col items-center px-4 sm:top-[calc(50%+4.75rem)]">
            <LoaderWordmark delay={timing.words} />
            <LoaderProgress progress={progress} delay={timing.progress} />
          </div>
        )}
      </motion.div>
    </div>
  )
}
