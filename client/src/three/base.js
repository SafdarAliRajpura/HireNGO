// Shared three.js foundation for every 3D scene. Raw three.js, no React wrapper.
// Scene modules should be lazy-loaded (dynamic import) so three never blocks first paint.

import {
  ACESFilmicToneMapping,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  WebGLRenderer,
} from 'three'

const PHONE_QUERY = '(max-width: 767px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const MAX_DELTA = 0.1 // seconds; stops big jumps after a pause or a slow frame

function matchesQuery(query) {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(query).matches
    : false
}

let webglSupport

/** True when the browser can create a WebGL context. The result is cached. */
export function supportsWebGL() {
  if (webglSupport !== undefined) return webglSupport
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    webglSupport = Boolean(gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    webglSupport = false
  }
  return webglSupport
}

const PALETTES = {
  light: Object.freeze({
    background: '#f6f1e7',
    surface: '#fffdf8',
    thread: '#1b1f4b',
    threadMuted: '#4a4f75',
    accent: '#f2a20c',
    glow: '#f5b335',
    madder: '#b23a2b',
    leaf: '#2f6a3d',
  }),
  dark: Object.freeze({
    background: '#0f1230',
    surface: '#171b45',
    thread: '#efe8d8',
    threadMuted: '#a9a6c4',
    accent: '#f5b335',
    glow: '#ffd27a',
    madder: '#e0614f',
    leaf: '#6fbf80',
  }),
}

/** Day or night thread colours as hex strings (THREE.Color accepts them directly). */
export function getPalette(theme = 'light') {
  return theme === 'dark' ? PALETTES.dark : PALETTES.light
}

export function easeOutCubic(t) {
  return 1 - (1 - t) ** 3
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
}

function disposeMaterial(material, seen) {
  if (seen.has(material)) return
  seen.add(material)
  for (const value of Object.values(material)) {
    if (value?.isTexture) value.dispose()
  }
  if (material.uniforms) {
    for (const uniform of Object.values(material.uniforms)) {
      if (uniform?.value?.isTexture) uniform.value.dispose()
    }
  }
  material.dispose()
}

function disposeScene(scene) {
  const seen = new Set()
  scene.traverse((object) => {
    object.geometry?.dispose()
    const { material } = object
    if (Array.isArray(material)) material.forEach((m) => disposeMaterial(m, seen))
    else if (material) disposeMaterial(material, seen)
  })
  for (const texture of [scene.background, scene.environment]) {
    if (texture?.isTexture) texture.dispose()
  }
}

/**
 * Creates a renderer, scene and camera on a canvas that is sized by CSS (for example
 * w-full h-full inside a sized wrapper).
 *
 * onFrame({ delta, elapsed, still, renderer, scene, camera, width, height }) runs before
 * each render. delta and elapsed are in seconds. still is true in reduced-motion mode,
 * where only single frames are drawn (on start, on resize and on renderOnce()).
 *
 * Returns null when WebGL cannot start, so the caller can show its static fallback.
 * Otherwise returns { renderer, scene, camera, renderOnce, dispose }.
 */
export function createStage(
  canvas,
  {
    onFrame,
    maxDpr,
    fov = 40,
    near = 0.1,
    far = 100,
    cameraPosition = [0, 0, 8],
    reducedMotion = matchesQuery(REDUCED_MOTION_QUERY),
  } = {},
) {
  let renderer
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    return null
  }

  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.setClearColor(0x000000, 0)

  const scene = new Scene()
  const camera = new PerspectiveCamera(fov, 1, near, far)
  camera.position.set(...cameraPosition)

  const frame = {
    delta: 0,
    elapsed: 0,
    still: reducedMotion,
    renderer,
    scene,
    camera,
    width: 0,
    height: 0,
  }

  let inView = false
  let pageVisible = !document.hidden
  let running = false
  let disposed = false
  let lastTime = 0

  function renderFrame(delta) {
    if (disposed || !frame.width || !frame.height) return
    frame.delta = delta
    frame.elapsed += delta
    onFrame?.(frame)
    renderer.render(scene, camera)
  }

  function tick(timeMs) {
    const now = timeMs / 1000
    const delta = lastTime ? Math.min(now - lastTime, MAX_DELTA) : 0
    lastTime = now
    renderFrame(delta)
  }

  function updateLoop() {
    const shouldRun =
      !disposed && !reducedMotion && inView && pageVisible && frame.width > 0 && frame.height > 0
    if (shouldRun && !running) {
      running = true
      lastTime = 0
      renderer.setAnimationLoop(tick)
    } else if (!shouldRun && running) {
      running = false
      renderer.setAnimationLoop(null)
    }
  }

  function resize(width, height) {
    frame.width = width
    frame.height = height
    if (!width || !height) return
    const cap = maxDpr ?? (matchesQuery(PHONE_QUERY) ? 1.5 : 2)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    // Keep a correct still frame when the loop is not running (reduced motion or paused).
    if (!running) renderFrame(0)
  }

  const resizeObserver = new ResizeObserver(([entry]) => {
    resize(entry.contentRect.width, entry.contentRect.height)
    updateLoop()
  })
  resizeObserver.observe(canvas)

  const intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting
      updateLoop()
    },
    { rootMargin: '100px' },
  )
  intersectionObserver.observe(canvas)

  function handleVisibility() {
    pageVisible = !document.hidden
    updateLoop()
  }
  document.addEventListener('visibilitychange', handleVisibility)

  function handleContextLost(event) {
    event.preventDefault()
    running = false
    renderer.setAnimationLoop(null)
  }
  function handleContextRestored() {
    updateLoop()
    if (!running) renderFrame(0)
  }
  canvas.addEventListener('webglcontextlost', handleContextLost)
  canvas.addEventListener('webglcontextrestored', handleContextRestored)

  function dispose() {
    if (disposed) return
    disposed = true
    running = false
    renderer.setAnimationLoop(null)
    resizeObserver.disconnect()
    intersectionObserver.disconnect()
    document.removeEventListener('visibilitychange', handleVisibility)
    canvas.removeEventListener('webglcontextlost', handleContextLost)
    canvas.removeEventListener('webglcontextrestored', handleContextRestored)
    disposeScene(scene)
    renderer.dispose()
    renderer.forceContextLoss()
  }

  return {
    renderer,
    scene,
    camera,
    /** Draws one frame now, for example after a theme change in reduced-motion mode. */
    renderOnce: () => renderFrame(0),
    dispose,
  }
}
