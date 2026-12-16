import { useEffect, useRef, useState } from 'react'
import useTheme from '../../theme/useTheme.js'
import JourneyPoster from './JourneyPoster.jsx'

/**
 * The 3D journey. Shows a static poster of the four stations until the section comes
 * within one viewport, then loads the three.js scene (its own lazy chunk) and fades it in
 * over 600ms. Keeps the poster if WebGL is missing or the scene fails.
 *
 * getProgress(): returns the scroll progress p (0 to 1). The scene reads it every frame,
 * so progress never passes through React state.
 */
export default function JourneyCanvas({ getProgress, className = '' }) {
  const { theme } = useTheme()
  const wrapperRef = useRef(null)
  const hostRef = useRef(null)
  const sceneRef = useRef(null)
  const themeRef = useRef(theme)
  const [near, setNear] = useState(false)
  const [live, setLive] = useState(false)

  // Start loading once the stage is within one viewport of the screen.
  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper || near) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setNear(true)
        observer.disconnect()
      },
      { rootMargin: '100% 0px' },
    )
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [near])

  // Pass theme changes to the running scene (and remember the theme for its start).
  useEffect(() => {
    themeRef.current = theme
    sceneRef.current?.setTheme(theme)
  }, [theme])

  useEffect(() => {
    if (!near) return undefined
    const host = hostRef.current
    let canvas = null
    let scene = null
    let frame = 0
    let stopped = false

    function stop() {
      stopped = true
      window.cancelAnimationFrame(frame)
      scene?.dispose()
      scene = null
      sceneRef.current = null
      canvas?.remove()
      canvas = null
    }

    function fallBack() {
      stop()
      setLive(false)
    }

    import('../../three/journeyScene.js')
      .then(({ createJourney }) => {
        if (stopped || !host) return
        // A fresh canvas per scene: a disposed WebGL context cannot be reused.
        canvas = document.createElement('canvas')
        canvas.className = 'block size-full'
        canvas.setAttribute('aria-hidden', 'true')
        host.appendChild(canvas)
        scene = createJourney(canvas, { theme: themeRef.current, getProgress, onError: fallBack })
        if (!scene) {
          fallBack()
          return
        }
        sceneRef.current = scene
        frame = window.requestAnimationFrame(() => setLive(true))
      })
      .catch(fallBack)

    return () => {
      stop()
      setLive(false)
    }
  }, [near, getProgress])

  return (
    <div ref={wrapperRef} aria-hidden="true" className={`pointer-events-none overflow-hidden ${className}`}>
      <JourneyPoster
        className={`absolute inset-0 size-full transition-opacity duration-600 ease-out motion-reduce:transition-none ${live ? 'opacity-0' : 'opacity-100'}`}
      />
      <div
        ref={hostRef}
        className={`absolute inset-0 transition-opacity duration-600 ease-out motion-reduce:transition-none ${live ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}
