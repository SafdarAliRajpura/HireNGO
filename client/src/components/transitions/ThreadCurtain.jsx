import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import Logo from '../brand/Logo.jsx'
import { curtainBus } from './curtainBus.js'

const STRIPS = Array.from({ length: 14 }, (_, index) => index)
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'

// Cover: each strip drops in 120ms, 30ms after the one on its left (about half a second).
// Reveal: each strip falls away in 300ms, 22ms apart (about 600ms).
const COVER = { duration: 120, stagger: 30, origin: 'top' }
const REVEAL = { duration: 300, stagger: 22, origin: 'bottom' }
const DOWN = [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }]
const UP = [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }]

// The mark fades in once the middle strips are down; its weft redraws (0.35s delay, 0.45s)
// so the reveal waits until at least 820ms after the cover began.
const MARK_IN_AT = 300
const REVEAL_NOT_BEFORE = 820
// If the new page never arrives (a failed chunk, say), lift the curtain anyway.
const MAX_WAIT = 5000

// Runs the same keyframes on every strip, left to right. Resolves when the last one ends.
function playStrips(strips, keyframes, { duration, stagger, origin }) {
  const animations = strips.map((strip, index) => {
    strip.getAnimations().forEach((animation) => animation.cancel())
    strip.style.transformOrigin = origin
    return strip.animate(keyframes, { duration, delay: index * stagger, easing: EASE, fill: 'both' })
  })
  return Promise.all(animations.map((animation) => animation.finished))
}

/**
 * The page transition: 14 indigo strips, each with a marigold thread down its middle.
 * A ThreadLink click asks (through curtainBus) for a cover: the strips drop from the top,
 * the route changes underneath while the logo's weft redraws in the middle, and once the
 * new page has rendered the strips fall away to the bottom. Browser back and forward play
 * only the fall-away. Rendered in Layout; does nothing for reduced motion, so links navigate
 * at once. Uses the Web Animations API, so each frame is set before the browser paints.
 */
export default function ThreadCurtain() {
  const reducedMotion = usePrefersReducedMotion()
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const [phase, setPhaseState] = useState('idle') // idle | covering | covered | revealing
  const [markKey, setMarkKey] = useState(0)
  const phaseRef = useRef('idle')
  const stripRefs = useRef([])
  const markRef = useRef(null)
  const markShown = useRef(false)
  const pendingRef = useRef(null)
  const coverStartRef = useRef(0)
  const timerRef = useRef(0)
  const lastPathRef = useRef(pathname)

  const setPhase = useCallback((next) => {
    phaseRef.current = next
    setPhaseState(next)
  }, [])

  const reveal = useCallback(() => {
    clearTimeout(timerRef.current)
    setPhase('revealing')
    if (markShown.current) {
      markShown.current = false
      markRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: EASE, fill: 'both' })
    }
    playStrips(stripRefs.current, UP, REVEAL)
      .then(() => {
        if (phaseRef.current === 'revealing') setPhase('idle')
      })
      .catch(() => {}) // cancelled by a new cover
  }, [setPhase])

  const cover = useCallback(
    (onCovered) => {
      const current = phaseRef.current
      // A second click while covering: the latest destination wins.
      if (current === 'covering') {
        pendingRef.current = onCovered
        return true
      }
      if (current === 'covered') {
        onCovered()
        return true
      }
      // While the strips are falling away, just navigate underneath them.
      if (current === 'revealing') return false

      pendingRef.current = onCovered
      coverStartRef.current = performance.now()
      setPhase('covering')
      setMarkKey((key) => key + 1) // remounts the logo, so its weft draws again
      markShown.current = true
      markRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 160,
        delay: MARK_IN_AT,
        easing: EASE,
        fill: 'both',
      })
      playStrips(stripRefs.current, DOWN, COVER)
        .then(() => {
          if (phaseRef.current !== 'covering') return
          setPhase('covered')
          timerRef.current = setTimeout(reveal, MAX_WAIT)
          const navigate = pendingRef.current
          pendingRef.current = null
          navigate?.()
        })
        .catch(() => {})
      return true
    },
    [reveal, setPhase],
  )

  useEffect(() => {
    if (reducedMotion) return undefined
    return curtainBus.listen(cover)
  }, [reducedMotion, cover])

  // A layout effect, so the strips are in place before the new page is first painted.
  useLayoutEffect(() => {
    const previous = lastPathRef.current
    lastPathRef.current = pathname
    if (reducedMotion || previous === pathname) return

    if (phaseRef.current === 'covered') {
      // React Router renders the new route in a transition, so a lazy page has finished
      // loading by now: lift the curtain once the weft has had time to redraw.
      clearTimeout(timerRef.current)
      const wait = Math.max(0, coverStartRef.current + REVEAL_NOT_BEFORE - performance.now())
      timerRef.current = setTimeout(reveal, wait)
    } else if (phaseRef.current === 'idle' && navigationType === 'POP') {
      reveal()
    }
  }, [pathname, navigationType, reducedMotion, reveal])

  useEffect(() => () => clearTimeout(timerRef.current), [])

  if (reducedMotion) return null

  return (
    <div
      aria-hidden="true"
      data-theme="dark"
      className={`fixed inset-0 z-[100] flex overflow-hidden ${phase === 'idle' ? 'pointer-events-none' : ''}`}
    >
      {STRIPS.map((index) => (
        <div
          key={index}
          ref={(element) => {
            stripRefs.current[index] = element
          }}
          className={`relative -mr-px h-full flex-1 ${index % 2 === 0 ? 'bg-indigo' : 'bg-[color-mix(in_oklab,var(--indigo)_90%,white)]'}`}
          style={{ transform: 'scaleY(0)' }}
        >
          <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-accent/70" />
        </div>
      ))}
      <div
        ref={markRef}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 scale-[2.25] text-fg"
        style={{ opacity: 0 }}
      >
        <Logo key={markKey} showWordmark={false} redraw />
      </div>
    </div>
  )
}
