import { useEffect, useRef, useState } from 'react'
import usePrefersReducedMotion from './usePrefersReducedMotion.js'

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3
}

/**
 * Counts from 0 to `end` once `start` becomes true, easing out over `duration` ms.
 * Returns { value, progress }: value is a whole number that lands exactly on `end`,
 * progress is the eased progress from 0 to 1 (use it to drive matching visuals).
 * It runs once and never restarts after finishing. With reduced motion it returns
 * the end value and progress 1 straight away.
 */
export default function useCountUp(end, { duration = 2000, start = false } = {}) {
  const reducedMotion = usePrefersReducedMotion()
  const [state, setState] = useState({ value: 0, progress: 0 })
  const finishedRef = useRef(false)

  useEffect(() => {
    if (reducedMotion || !start || finishedRef.current) return undefined
    let frame = 0
    let startTime = null

    function tick(now) {
      startTime ??= now
      const t = Math.min(1, (now - startTime) / duration)
      if (t >= 1) {
        finishedRef.current = true
        setState({ value: end, progress: 1 })
        return
      }
      const eased = easeOutCubic(t)
      setState({ value: Math.round(end * eased), progress: eased })
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [start, end, duration, reducedMotion])

  return reducedMotion ? { value: end, progress: 1 } : state
}
