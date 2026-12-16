import { useEffect, useRef, useState } from 'react'
import useLoaderDone from '../../hooks/useLoaderDone.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import useTheme from '../../theme/useTheme.js'
import LoomFallback from './LoomFallback.jsx'

/** Runs callback once the browser is idle. Returns a cancel function. */
function whenIdle(callback) {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(callback, { timeout: 2000 })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(callback, 300)
  return () => window.clearTimeout(id)
}

/**
 * The hero's 3D loom. Shows the static SVG loom first, then loads the three.js scene
 * (a separate lazy chunk) when the browser is idle and fades it in over 600ms.
 * Keeps the SVG if WebGL is missing or the scene fails. Waits while the loading screen is up,
 * so the scene's start-up work never stutters the loader.
 *
 * dye: the selected cause's colour (hex), or null.
 */
export default function LoomCanvas({ dye = null, className = '' }) {
  const { theme } = useTheme()
  const reducedMotion = usePrefersReducedMotion()
  const loaderDone = useLoaderDone()
  const hostRef = useRef(null)
  const loomRef = useRef(null)
  const latestRef = useRef({ theme, dye })
  const [live, setLive] = useState(false)

  // Pass theme and dye changes to the running scene (and remember them for its start).
  useEffect(() => {
    latestRef.current = { theme, dye }
    loomRef.current?.setTheme(theme)
    loomRef.current?.setDye(dye)
  }, [theme, dye])

  useEffect(() => {
    if (!loaderDone) return undefined
    const host = hostRef.current
    let canvas = null
    let loom = null
    let frame = 0
    let stopped = false

    function stop() {
      stopped = true
      window.cancelAnimationFrame(frame)
      loom?.dispose()
      loom = null
      loomRef.current = null
      canvas?.remove()
      canvas = null
    }

    function fallBack() {
      stop()
      setLive(false)
    }

    const cancelIdle = whenIdle(async () => {
      try {
        const { createLoom } = await import('../../three/loomScene.js')
        if (stopped || !host) return
        // A fresh canvas per scene: a disposed WebGL context cannot be reused.
        canvas = document.createElement('canvas')
        canvas.className = 'block size-full'
        canvas.setAttribute('aria-hidden', 'true')
        host.appendChild(canvas)
        loom = createLoom(canvas, { ...latestRef.current, reducedMotion, onError: fallBack })
        if (!loom) {
          fallBack()
          return
        }
        loomRef.current = loom
        frame = window.requestAnimationFrame(() => setLive(true))
      } catch {
        fallBack()
      }
    })

    return () => {
      cancelIdle()
      stop()
      setLive(false)
    }
  }, [reducedMotion, loaderDone])

  return (
    <div aria-hidden="true" className={`pointer-events-none overflow-hidden ${className}`}>
      <LoomFallback
        dye={dye}
        className={`absolute inset-0 size-full transition-opacity duration-600 ease-out motion-reduce:transition-none ${live ? 'opacity-0' : 'opacity-100'}`}
      />
      <div
        ref={hostRef}
        className={`absolute inset-0 transition-opacity duration-600 ease-out motion-reduce:transition-none ${live ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}
