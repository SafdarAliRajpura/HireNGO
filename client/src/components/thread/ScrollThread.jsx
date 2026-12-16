import { motion, useMotionValue, useMotionValueEvent, useScroll, useSpring } from 'motion/react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import Knot from './Knot.jsx'

const ANCHOR_SELECTOR = '[data-thread-anchor]' // headings the thread passes close to
const SKIP_SELECTOR = '[data-thread-skip]' // regions it jumps over (the pinned journey stage)
const ANCHOR_GAP = 28 // px between a heading's text and the thread beside it (md and up)
const STUB_GAP = 14 // px between a heading's text and its short static thread (below md)
const EDGE = 24 // the thread keeps this far from the container's sides
const STUB_EDGE = 8
const TAIL_MIN = 160 // shorter leftovers at the bottom get no closing curve
const SAMPLE_STEP = 6 // px of path length between lookup samples
const REBUILD_DELAY = 150 // ms, debounce for resizes
const SPRING = { stiffness: 120, damping: 30 }

const round = (value) => Math.round(value * 10) / 10

/** The element's top in container coordinates, from layout (so reveal transforms don't count). */
function topWithin(element, container) {
  let top = 0
  let node = element
  while (node && node !== container) {
    top += node.offsetTop
    node = node.offsetParent
  }
  return node === container ? top : null
}

/** The box around a heading's text (narrower than the heading when it is centred). */
function textBox(element) {
  const range = document.createRange()
  range.selectNodeContents(element)
  const rect = range.getBoundingClientRect()
  return rect.width ? rect : element.getBoundingClientRect()
}

function measure(container) {
  const box = container.getBoundingClientRect()
  const width = container.clientWidth
  const height = container.offsetHeight
  const anchors = []
  for (const element of container.querySelectorAll(ANCHOR_SELECTOR)) {
    const top = topWithin(element, container)
    if (top === null) continue
    const text = textBox(element)
    anchors.push({
      top,
      bottom: top + element.offsetHeight,
      y: top + element.offsetHeight / 2,
      left: text.left - box.left,
      right: text.right - box.left,
    })
  }
  const skips = []
  for (const element of container.querySelectorAll(SKIP_SELECTOR)) {
    const top = topWithin(element, container)
    if (top !== null) skips.push({ top, bottom: top + element.offsetHeight })
  }
  return { width, height, anchors, skips }
}

/**
 * Builds one thread from the top centre (under the hero's scroll cue) down the page. It passes
 * each heading on alternate sides, joined by cubic Beziers with vertical tangents, so every
 * stretch is a gentle S. Over a skip region it lifts (a move) and carries on below it.
 */
function buildThread({ width, height, anchors, skips }) {
  const clampX = (x) => Math.min(width - EDGE, Math.max(EDGE, x))
  const stops = anchors.map((anchor, index) => {
    const left = index % 2 === 0 // left of the first heading, right of the next, and so on
    return {
      ...anchor,
      x: clampX(left ? anchor.left - ANCHOR_GAP : anchor.right + ANCHOR_GAP),
      stubX: left
        ? Math.max(STUB_EDGE, anchor.left - STUB_GAP)
        : Math.min(width - STUB_EDGE, anchor.right + STUB_GAP),
    }
  })

  let previous = { x: width / 2, y: 0 }
  let d = `M${round(previous.x)} 0`
  const curveTo = (point) => {
    const half = (point.y - previous.y) / 2
    d += ` C${round(previous.x)} ${round(previous.y + half)} ${round(point.x)} ${round(point.y - half)} ${round(point.x)} ${round(point.y)}`
    previous = point
  }

  let finished = false
  stops.forEach((stop, index) => {
    if (finished) return
    curveTo(stop)
    const nextY = stops[index + 1]?.y ?? height
    const skip = skips.find((region) => region.top >= stop.y && region.top < nextY)
    if (!skip) return
    if (skip.bottom >= height - TAIL_MIN) {
      finished = true // the skipped region runs to the end
      return
    }
    previous = { x: previous.x, y: skip.bottom }
    d += ` M${round(previous.x)} ${round(previous.y)}`
  })
  if (!finished && height - previous.y > TAIL_MIN) curveTo({ x: width / 2, y: height })

  return { width, height, d, stops }
}

/** Path length at which the thread reaches height y (the lookup's ys never decrease). */
function lengthAtY(lookup, y) {
  const { ys, lengths } = lookup
  const last = ys.length - 1
  if (y <= ys[0]) return 0
  if (y >= ys[last]) return lengths[last]
  let low = 0
  let high = last
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (ys[mid] < y) low = mid
    else high = mid
  }
  const span = ys[high] - ys[low]
  const t = span > 0 ? (y - ys[low]) / span : 0
  return lengths[low] + (lengths[high] - lengths[low]) * t
}

/**
 * The marigold thread that draws itself down the home page as you scroll. Place it inside a
 * `relative isolate` container that wraps the sections (which sit at z-10). From md up it is
 * one thread with a glowing needle at its tip and a knot at each heading; below md each
 * heading gets a short static thread instead. Reduced motion shows the whole thread, still.
 */
export default function ScrollThread({ containerRef }) {
  const reducedMotion = usePrefersReducedMotion()
  const glowId = `${useId().replace(/:/g, '')}-needle`
  const pathRef = useRef(null)
  const lookupRef = useRef(null)
  const [thread, setThread] = useState(null)
  const [reached, setReached] = useState(0)

  const drawn = useMotionValue(0) // share of the path drawn, 0 to 1
  const pathOpacity = useMotionValue(0)
  const tipX = useMotionValue(0)
  const tipY = useMotionValue(0)
  const tipOpacity = useMotionValue(0)

  const { scrollYProgress } = useScroll({ target: containerRef, offset: ['start 80%', 'end end'] })
  const progress = useSpring(scrollYProgress, SPRING)

  // Measure the container and its headings, and rebuild the path when anything changes size.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined
    let timer = 0
    const rebuild = () => {
      const next = buildThread(measure(container))
      setThread((current) =>
        current && current.d === next.d && current.width === next.width && current.height === next.height
          ? current
          : next,
      )
    }
    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(rebuild, REBUILD_DELAY)
    }
    rebuild()
    const observer = new ResizeObserver(schedule)
    observer.observe(container)
    window.addEventListener('resize', schedule)
    document.fonts?.ready.then(schedule)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [containerRef])

  /** Moves the drawn end, the needle and the knots to scroll progress p. */
  const update = useCallback(
    (p) => {
      const lookup = lookupRef.current
      const path = pathRef.current
      if (!lookup || !path || reducedMotion) return
      // The tip runs from the container's top (at 80% of the screen) to its bottom.
      const length = lengthAtY(lookup, p * lookup.height)
      drawn.set(lookup.total ? length / lookup.total : 0)
      pathOpacity.set(length > 0.5 ? 1 : 0)
      const point = path.getPointAtLength(length)
      tipX.set(point.x)
      tipY.set(point.y)
      tipOpacity.set(length > 0.5 && length < lookup.total - 0.5 ? 1 : 0)
      let count = 0
      while (count < lookup.anchorLengths.length && lookup.anchorLengths[count] <= length + 1) count++
      setReached(count)
    },
    [reducedMotion, drawn, pathOpacity, tipX, tipY, tipOpacity],
  )

  // After each rebuild, sample the path once: height to length, and each heading's length.
  useLayoutEffect(() => {
    const path = pathRef.current
    lookupRef.current = null
    if (!thread || !path) return
    try {
      const total = path.getTotalLength()
      const count = Math.max(2, Math.ceil(total / SAMPLE_STEP) + 1)
      const ys = new Float32Array(count)
      const lengths = new Float32Array(count)
      let lowest = 0
      for (let i = 0; i < count; i++) {
        const length = Math.min(total, i * SAMPLE_STEP)
        lowest = Math.max(lowest, path.getPointAtLength(length).y)
        ys[i] = lowest
        lengths[i] = length
      }
      const lookup = { total, ys, lengths, height: thread.height }
      lookup.anchorLengths = thread.stops.map((stop) => lengthAtY(lookup, stop.y))
      lookupRef.current = lookup
    } catch {
      return // the path cannot be measured (for example while hidden); stay as it is
    }
    update(progress.get())
  }, [thread, update, progress])

  useMotionValueEvent(progress, 'change', update)

  const allDrawn = reducedMotion

  return (
    <>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={thread ? `0 0 ${thread.width} ${thread.height}` : undefined}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-0 hidden size-full overflow-visible md:block"
      >
        <defs>
          <radialGradient id={glowId}>
            <stop offset="0" style={{ stopColor: 'var(--accent)' }} stopOpacity="0.55" />
            <stop offset="1" style={{ stopColor: 'var(--accent)' }} stopOpacity="0" />
          </radialGradient>
        </defs>
        {thread && (
          <motion.path
            ref={pathRef}
            d={thread.d}
            fill="none"
            strokeWidth="2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-accent"
            style={allDrawn ? undefined : { pathLength: drawn, opacity: pathOpacity }}
          />
        )}
        {thread && !reducedMotion && (
          // The needle: a bright point with a soft marigold glow, riding the drawn end.
          <motion.g style={{ x: tipX, y: tipY, opacity: tipOpacity }}>
            <circle r="12" fill={`url(#${glowId})`} />
            <circle r="3.5" className="fill-accent" />
            <circle r="1.4" className="fill-white/90" />
          </motion.g>
        )}
      </svg>

      {/* Above the sections, so knots show on solid bands too; they sit beside headings, never on text. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
        {thread?.stops.map((stop, index) => {
          const on = allDrawn || index < reached
          const height = stop.bottom - stop.top + 20
          return (
            <div key={`${index}-${stop.top}`}>
              <motion.span
                className="absolute hidden -translate-1/2 md:flex"
                style={{ left: stop.x, top: stop.y }}
                initial={false}
                animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* A new key each time it appears, so the knot pulses once per arrival. */}
                <Knot key={on ? 'on' : 'off'} size="md" pulse="once" />
              </motion.span>

              {/* Below md: a short static thread beside the heading instead. */}
              <svg
                width="12"
                height={height}
                viewBox={`0 0 12 ${height}`}
                className="absolute md:hidden"
                style={{ left: stop.stubX - 6, top: stop.top - 10 }}
              >
                <path
                  d={`M6 1C11 ${round(height * 0.35)} 1 ${round(height * 0.65)} 6 ${height - 5}`}
                  fill="none"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="stroke-accent"
                />
                <circle cx="6" cy={height - 4} r="2.5" className="fill-accent" />
              </svg>
            </div>
          )
        })}
      </div>
    </>
  )
}
