import { motion, useSpring } from 'motion/react'
import { useEffect } from 'react'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import WovenPattern from '../thread/WovenPattern.jsx'

const MAX_SHIFT = 12 // px
const SPRING = { stiffness: 40, damping: 18, mass: 1 } // slow and soft, like cloth settling

/**
 * A large, quiet weave that drifts a little against the pointer (at most 12px, eased),
 * fading out toward the edges. Fills its nearest positioned parent. Still for reduced motion.
 */
export default function WeaveParallax({ className = '' }) {
  const reducedMotion = usePrefersReducedMotion()
  const x = useSpring(0, SPRING)
  const y = useSpring(0, SPRING)

  useEffect(() => {
    if (reducedMotion) {
      x.jump(0)
      y.jump(0)
      return undefined
    }
    function handlePointerMove(event) {
      if (event.pointerType === 'touch') return
      x.set((0.5 - event.clientX / window.innerWidth) * 2 * MAX_SHIFT)
      y.set((0.5 - event.clientY / window.innerHeight) * 2 * MAX_SHIFT)
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', handlePointerMove)
  }, [reducedMotion, x, y])

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)] ${className}`}
    >
      <motion.div className="absolute -inset-4" style={{ x, y }}>
        <WovenPattern color="var(--fg)" weftColor="var(--accent)" density={0.45} opacity={0.08} />
      </motion.div>
    </div>
  )
}
