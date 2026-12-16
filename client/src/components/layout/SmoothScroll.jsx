import { ReactLenis } from 'lenis/react'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'

// anchors: in-page #links scroll through Lenis instead of jumping.
const LENIS_OPTIONS = { lerp: 0.1, anchors: true }

/**
 * Smooth scrolling for the whole page. Lenis is mounted as a sibling in root mode,
 * so toggling reduced motion adds or removes it without remounting the app.
 * To scroll from code, use the useScrollTo() hook in src/hooks/useScrollTo.js.
 */
export default function SmoothScroll({ children }) {
  const reducedMotion = usePrefersReducedMotion()

  return (
    <>
      {!reducedMotion && <ReactLenis root options={LENIS_OPTIONS} />}
      {children}
    </>
  )
}
