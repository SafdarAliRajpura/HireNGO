import { useEffect, useRef, useState } from 'react'

// The thread is a chain of points: the first sits on the pointer and each one closes part
// of the gap to the one before it every frame, so the thread trails with a little slack.
const TRAIL_POINTS = 18
const FOLLOW = 0.42 // share of the gap closed per frame at 60fps
const THREAD_WIDTH = 2
const IDLE_MS = 1000 // the loop stops after this long without movement

const INTERACTIVE =
  'a[href], button, [role="button"], summary, label, select, input[type="checkbox"], input[type="radio"], input[type="button"], input[type="submit"], input[type="reset"]'
const TEXT_INPUT =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="range"]):not([type="color"]), textarea, [contenteditable=""], [contenteditable="true"]'

function readAccent() {
  return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#f2a20c'
}

function modeFor(target) {
  if (!(target instanceof Element)) return 'dot'
  if (target.closest(TEXT_INPUT)) return 'off'
  if (target.closest(INTERACTIVE)) return 'ring'
  return 'dot'
}

/**
 * A needle for fine pointers: an 8px marigold dot that sits exactly on the pointer, trailing
 * a fading thread drawn on a full-screen canvas. Over links and buttons the dot grows into a
 * 36px stitched ring; over text fields it steps aside for the usual text cursor. While it is
 * shown, the system pointer is hidden (the needle-cursor class, see index.css). It sits above
 * the page curtain and the loading screen, and has its own view-transition names so it stays
 * live during the theme's indigo dip. Layout renders it only for a fine pointer without
 * reduced motion. The canvas loop pauses after a second without movement and while the tab
 * is hidden.
 */
export default function NeedleCursor() {
  const canvasRef = useRef(null)
  const needleRef = useRef(null)
  const [mode, setMode] = useState('hidden') // hidden | dot | ring | off

  // The system pointer gives way once the needle has appeared, and comes back if it goes.
  const active = mode !== 'hidden'
  useEffect(() => {
    document.documentElement.classList.toggle('needle-cursor', active)
    return () => document.documentElement.classList.remove('needle-cursor')
  }, [active])

  useEffect(() => {
    const canvas = canvasRef.current
    const needle = needleRef.current
    const context = canvas?.getContext('2d')
    if (!context || !needle) return undefined

    const points = []
    let pointer = null
    let showThread = true
    let colour = readAccent()
    let frame = 0
    let lastFrame = 0
    let lastMove = 0
    let width = 0
    let height = 0

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
      lastFrame = 0
    }

    const settle = () => {
      if (pointer) points.forEach((point) => Object.assign(point, pointer))
      context.clearRect(0, 0, width, height)
    }

    const drawThread = () => {
      context.clearRect(0, 0, width, height)
      if (!showThread) return
      context.strokeStyle = colour
      context.lineCap = 'round'
      // Quadratic pieces through the midpoints give a smooth line; each piece is thinner
      // and fainter than the last, so the thread fades toward its tail.
      let start = points[0]
      for (let index = 1; index < points.length - 1; index += 1) {
        const point = points[index]
        const next = points[index + 1]
        const end = { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 }
        const fade = 1 - index / (points.length - 1)
        context.globalAlpha = 0.85 * fade
        context.lineWidth = 0.5 + THREAD_WIDTH * fade
        context.beginPath()
        context.moveTo(start.x, start.y)
        context.quadraticCurveTo(point.x, point.y, end.x, end.y)
        context.stroke()
        start = end
      }
      context.globalAlpha = 1
    }

    const tick = (time) => {
      const elapsed = lastFrame ? Math.min(64, time - lastFrame) : 16.7
      lastFrame = time
      const pull = 1 - (1 - FOLLOW) ** (elapsed / 16.7)
      Object.assign(points[0], pointer)
      for (let index = 1; index < points.length; index += 1) {
        points[index].x += (points[index - 1].x - points[index].x) * pull
        points[index].y += (points[index - 1].y - points[index].y) * pull
      }
      drawThread()

      if (performance.now() - lastMove > IDLE_MS) {
        settle()
        stop()
        return
      }
      frame = requestAnimationFrame(tick)
    }

    const start = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(tick)
    }

    const handleMove = (event) => {
      if (event.pointerType === 'touch') return
      pointer = { x: event.clientX, y: event.clientY }
      if (points.length === 0) {
        for (let index = 0; index < TRAIL_POINTS; index += 1) points.push({ ...pointer })
      }
      lastMove = performance.now()
      // The dot follows the pointer exactly, straight from the event.
      needle.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`
      setMode((current) => (current === 'hidden' ? modeFor(event.target) : current))
      start()
    }

    const handleOver = (event) => {
      if (event.pointerType === 'touch') return
      const next = modeFor(event.target)
      showThread = next !== 'off'
      setMode(next)
    }

    const handleLeave = () => {
      setMode('hidden')
      stop()
      settle()
    }

    const handleVisibility = () => {
      if (document.hidden) stop()
    }

    // The thread takes the page's marigold, which changes with the theme.
    const themeObserver = new MutationObserver(() => {
      colour = readAccent()
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', handleMove, { passive: true })
    document.addEventListener('pointerover', handleOver, { passive: true })
    document.documentElement.addEventListener('pointerleave', handleLeave)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      stop()
      themeObserver.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', handleMove)
      document.removeEventListener('pointerover', handleOver)
      document.documentElement.removeEventListener('pointerleave', handleLeave)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  const visible = mode === 'dot' || mode === 'ring'

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[120] size-full [view-transition-name:needle-thread]"
      />
      <div
        ref={needleRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[121] [view-transition-name:needle-dot]"
        style={{ transform: 'translate3d(-100px, -100px, 0)' }}
      >
        <div
          className={`relative size-9 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ${visible ? 'opacity-100' : 'opacity-0'}`}
        >
          <span
            className={`absolute inset-0 m-auto size-2 rounded-full bg-accent shadow-knot transition-[scale,opacity] duration-300 ease-thread ${mode === 'ring' ? 'scale-[4.5] opacity-0' : 'scale-100 opacity-100'}`}
          />
          <svg
            viewBox="0 0 36 36"
            className={`absolute inset-0 size-9 [filter:drop-shadow(0_0_1.5px_var(--bg))] transition-[scale,opacity] duration-300 ease-thread ${mode === 'ring' ? 'scale-100 animate-stitch-spin opacity-100' : 'scale-[0.22] opacity-0'}`}
          >
            <circle cx="18" cy="18" r="16.5" fill="none" strokeWidth="1.75" strokeDasharray="4 3.5" className="stroke-accent" />
          </svg>
        </div>
      </div>
    </>
  )
}
