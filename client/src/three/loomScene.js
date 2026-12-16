// The hero loom: warp threads that sway, marigold wefts that weave over and under them,
// and knots that glow where a person meets a cause. Raw three.js on top of base.js.
// LoomCanvas loads this module with a dynamic import, so three.js stays out of the main bundle.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  LinearSRGBColorSpace,
  NormalBlending,
  Points,
  ShaderMaterial,
} from 'three'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { createStage, easeInOutCubic, easeOutCubic, getPalette, supportsWebGL } from './base.js'
import { KNOT_COUNT, WARP_COUNT, WARP_COUNT_NARROW, WEFT_ROWS, knotCrossings } from './loomLayout.js'

const TAU = Math.PI * 2

const NARROW_WIDTH = 768 // below this only WARP_COUNT_NARROW warps show
const NARROW_STEP = WARP_COUNT / WARP_COUNT_NARROW
const WARP_POINTS = 90
const WEFT_POINTS = 160
const WEFT_COUNT = WEFT_ROWS.length

const OVERSCAN = 1.08 // threads run a little past the edges of the view
const WEAVE_DEPTH = 0.04 // how far a weft rises over (or dips under) a warp

const POINTER_RADIUS_PX = 120
const POINTER_PULL = 0.5 // share of the distance a thread moves toward the pointer at the centre
const POINTER_EASE = 0.08 // lerp factor per 60fps frame
const IDLE_AFTER_MS = 3000

const DYE_MS = 600
const THEME_MS = 350

// Thread colours on top of base.js's palette. Strengths mix a thread colour into the
// background, so threads stay quiet behind the hero text.
const TONES = {
  light: {
    warps: ['#1b1f4b', '#2e3585', '#4a4f75'], // indigo tones on khadi
    strength: [0.26, 0.5],
    dyeStrength: [0.42, 0.7],
    dyeLift: 0,
    weftStrength: 0.85,
    knotBlending: NormalBlending, // additive light vanishes on a pale background
  },
  dark: {
    warps: ['#a9a6c4', '#c4c0e2', '#8a86b4'], // soft lavender
    strength: [0.24, 0.5],
    dyeStrength: [0.5, 0.8],
    dyeLift: 0.28, // lightens dyes so they read on indigo night
    weftStrength: 0.85,
    knotBlending: AdditiveBlending,
  },
}

const KNOT_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aGlow;
  uniform float uPixelRatio;
  varying float vGlow;

  void main() {
    vGlow = aGlow;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio;
  }
`

const KNOT_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColor;
  varying float vGlow;

  void main() {
    float shape = texture2D(uMap, gl_PointCoord).a;
    float flare = clamp(vGlow - 1.0, 0.0, 1.0);
    vec3 color = mix(uColor, vec3(1.0, 0.95, 0.82), flare * shape * 0.6);
    gl_FragColor = vec4(color, clamp(shape * vGlow, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`

/** Small seeded random generator, so the loom looks the same on every visit. */
function seededRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function between(random, min, max) {
  return min + random() * (max - min)
}

/** 1 at the centre, easing smoothly to 0 at the radius. */
function falloff(distance, radius) {
  if (distance >= radius) return 0
  const t = 1 - distance / radius
  return t * t * (3 - 2 * t)
}

function createWarps(random) {
  return Array.from({ length: WARP_COUNT }, (_, index) => ({
    index,
    jitter: between(random, -0.18, 0.18), // share of the gap, so the warp is not machine-even
    tone: Math.floor(random() * 3),
    strength: random(),
    width: between(random, 1.5, 2.5),
    amp1: between(random, 0.03, 0.07),
    freq1: between(random, 0.45, 0.85),
    speed1: between(random, 0.22, 0.42),
    phase1: between(random, 0, TAU),
    amp2: between(random, 0.012, 0.028),
    freq2: between(random, 1.2, 2),
    speed2: between(random, 0.45, 0.75),
    phase2: between(random, 0, TAU),
    amp3: between(random, 0.015, 0.04),
    speed3: between(random, 0.08, 0.16),
    phase3: between(random, 0, TAU),
  }))
}

function createWefts(random) {
  return WEFT_ROWS.map((row, index) => ({
    row: row + between(random, -0.02, 0.02),
    parity: index % 2, // neighbouring wefts go over and under in turn: a plain weave
    width: between(random, 2, 2.5),
    driftAmp: between(random, 0.06, 0.12),
    driftSpeed: between(random, 0.12, 0.22),
    driftPhase: between(random, 0, TAU),
    waveAmp: between(random, 0.025, 0.05),
    waveFreq: between(random, 0.35, 0.6),
    waveSpeed: between(random, 0.2, 0.35),
    wavePhase: between(random, 0, TAU),
  }))
}

function createKnots(random) {
  const offsets = Array.from({ length: KNOT_COUNT }, () => random())
  return knotCrossings(offsets).map((crossing) => ({
    ...crossing,
    size: between(random, 20, 28),
    phase: between(random, 0, TAU),
    speed: between(random, 1.2, 2),
  }))
}

function warpSway(warp, y, t) {
  return (
    warp.amp1 * Math.sin(y * warp.freq1 + t * warp.speed1 + warp.phase1) +
    warp.amp2 * Math.sin(y * warp.freq2 - t * warp.speed2 + warp.phase2) +
    warp.amp3 * Math.sin(t * warp.speed3 + warp.phase3)
  )
}

function weftY(weft, rowY, x, t) {
  return rowY + weft.waveAmp * Math.sin(x * weft.waveFreq + t * weft.waveSpeed + weft.wavePhase)
}

// LineGeometry stores segments as (start, end) pairs, so each inner point is written twice.
function writePoint(array, index, count, x, y, z) {
  if (index < count - 1) {
    const offset = index * 6
    array[offset] = x
    array[offset + 1] = y
    array[offset + 2] = z
  }
  if (index > 0) {
    const offset = index * 6 - 3
    array[offset] = x
    array[offset + 1] = y
    array[offset + 2] = z
  }
}

function createGlowTexture() {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.17, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.24, 'rgba(255, 255, 255, 0.55)')
  gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)')
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  return new CanvasTexture(canvas)
}

function createThread(scene, pointCount, width) {
  const geometry = new LineGeometry()
  geometry.setPositions(new Float32Array(pointCount * 3))
  const buffer = geometry.attributes.instanceStart.data
  buffer.setUsage(DynamicDrawUsage)
  const material = new LineMaterial({ linewidth: width, worldUnits: false })
  material.toneMapped = false
  const line = new Line2(geometry, material)
  line.frustumCulled = false // threads move every frame; skip bounding-sphere updates
  scene.add(line)
  return { line, material, buffer, array: buffer.array }
}

// Mixes two hex colours the way they look on screen (in sRGB), then stores the result
// in three's linear working space. `into` receives the result.
const WHITE = new Color(1, 1, 1)
const mixScratchA = new Color()
const mixScratchB = new Color()
function mixHex(into, fromHex, toHex, amount, lift = 0) {
  mixScratchA.setStyle(fromHex, LinearSRGBColorSpace)
  mixScratchB.setStyle(toHex, LinearSRGBColorSpace)
  if (lift) mixScratchB.lerp(WHITE, lift)
  return into.copy(mixScratchA).lerp(mixScratchB, amount).convertSRGBToLinear()
}

let activeLoom = null

/**
 * Starts the loom on a canvas sized by CSS. Returns null when WebGL is unavailable, so the
 * caller keeps its static fallback. Otherwise returns { setDye, setTheme, dispose }.
 *
 * theme: 'light' or 'dark'. dye: a hex colour or null. reducedMotion: draw still frames only.
 * onError(error): called once if a frame throws; the caller should dispose and fall back.
 */
export function createLoom(canvas, { theme = 'light', dye = null, reducedMotion, onError } = {}) {
  if (!supportsWebGL()) return null

  const random = seededRandom(20260607)
  const warps = createWarps(random)
  const wefts = createWefts(random)
  const knots = createKnots(random)

  let currentTheme = theme === 'dark' ? 'dark' : 'light'
  let currentDye = dye || null
  let failed = false
  let ready = false

  // Layout, recomputed when the canvas size changes.
  let viewW = 0
  let viewH = 0
  let pxToWorld = 0
  let lastWidth = 0
  let lastHeight = 0
  let activeStep = 1
  let activeCount = WARP_COUNT

  // Work buffers, allocated once.
  const warpX = new Float32Array(WARP_COUNT * WARP_POINTS)
  const crossings = new Float32Array(WEFT_COUNT * WARP_COUNT)
  const weftRowY = new Float32Array(WEFT_COUNT)

  const pointer = {
    x: 0,
    y: 0,
    px: 0,
    py: 0,
    clientX: 0,
    clientY: 0,
    hasPosition: false,
    lastMove: -Infinity,
  }
  const touchOnly = window.matchMedia?.('(hover: none)').matches ?? false

  // Colour tween shared by dye and theme changes.
  const tween = { progress: 1, duration: DYE_MS }
  const warpFrom = warps.map(() => new Color())
  const warpTo = warps.map(() => new Color())
  const weftFrom = new Color()
  const weftTo = new Color()
  const knotFrom = new Color()
  const knotTo = new Color()

  // Flare: every few seconds one knot shines brighter.
  let flareIndex = -1
  let flareStart = 0
  let nextFlare = 2

  const stage = createStage(canvas, {
    reducedMotion,
    onFrame: (frame) => {
      if (failed || !ready) return
      try {
        step(frame)
      } catch (error) {
        failed = true
        queueMicrotask(() => onError?.(error))
      }
    },
  })
  if (!stage) return null
  const { scene, renderer } = stage

  const warpThreads = warps.map((warp) => createThread(scene, WARP_POINTS, warp.width))
  const weftThreads = wefts.map((weft) => createThread(scene, WEFT_POINTS, weft.width))

  const knotPositions = new Float32Array(KNOT_COUNT * 3)
  const knotSizes = new Float32Array(KNOT_COUNT)
  const knotGlows = new Float32Array(KNOT_COUNT)
  const knotGeometry = new BufferGeometry()
  const positionAttribute = new BufferAttribute(knotPositions, 3).setUsage(DynamicDrawUsage)
  const sizeAttribute = new BufferAttribute(knotSizes, 1).setUsage(DynamicDrawUsage)
  const glowAttribute = new BufferAttribute(knotGlows, 1).setUsage(DynamicDrawUsage)
  knotGeometry.setAttribute('position', positionAttribute)
  knotGeometry.setAttribute('aSize', sizeAttribute)
  knotGeometry.setAttribute('aGlow', glowAttribute)
  const knotMaterial = new ShaderMaterial({
    uniforms: {
      uMap: { value: createGlowTexture() },
      uColor: { value: new Color() },
      uPixelRatio: { value: 1 },
    },
    vertexShader: KNOT_VERTEX,
    fragmentShader: KNOT_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  knotMaterial.toneMapped = false
  const knotPoints = new Points(knotGeometry, knotMaterial)
  knotPoints.frustumCulled = false
  knotPoints.renderOrder = 2
  scene.add(knotPoints)

  function computeTargets() {
    const palette = getPalette(currentTheme)
    const tones = TONES[currentTheme]
    warps.forEach((warp, index) => {
      if (currentDye) {
        const [min, max] = tones.dyeStrength
        mixHex(warpTo[index], palette.background, currentDye, min + warp.strength * (max - min), tones.dyeLift)
      } else {
        const [min, max] = tones.strength
        mixHex(warpTo[index], palette.background, tones.warps[warp.tone], min + warp.strength * (max - min))
      }
    })
    mixHex(weftTo, palette.background, palette.accent, tones.weftStrength)
    knotTo.set(currentTheme === 'dark' ? palette.glow : palette.accent)
    knotMaterial.blending = tones.knotBlending
  }

  function applyColors(progress) {
    const eased = easeInOutCubic(progress)
    for (let i = 0; i < WARP_COUNT; i++) {
      warpThreads[i].material.color.lerpColors(warpFrom[i], warpTo[i], eased)
    }
    for (let i = 0; i < WEFT_COUNT; i++) {
      weftThreads[i].material.color.lerpColors(weftFrom, weftTo, eased)
    }
    knotMaterial.uniforms.uColor.value.lerpColors(knotFrom, knotTo, eased)
  }

  /** Starts a colour blend from the current colours to the new targets. */
  function retarget(duration) {
    for (let i = 0; i < WARP_COUNT; i++) warpFrom[i].copy(warpThreads[i].material.color)
    weftFrom.copy(weftThreads[0].material.color)
    knotFrom.copy(knotMaterial.uniforms.uColor.value)
    computeTargets()
    tween.duration = duration
    tween.progress = reducedMotion ? 1 : 0
    if (reducedMotion) {
      applyColors(1)
      stage.renderOnce()
    }
  }

  // Start in the right colours, with no blend.
  computeTargets()
  warpTo.forEach((color, index) => warpFrom[index].copy(color))
  weftFrom.copy(weftTo)
  knotFrom.copy(knotTo)
  applyColors(1)

  function layout(width, height, camera) {
    viewH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)
    viewW = viewH * camera.aspect
    pxToWorld = viewH / height
    activeStep = width < NARROW_WIDTH ? NARROW_STEP : 1
    activeCount = WARP_COUNT / activeStep
    for (let i = 0; i < WARP_COUNT; i++) {
      warpThreads[i].line.visible = i % activeStep === 0
      warpThreads[i].material.resolution.set(width, height)
    }
    for (let i = 0; i < WEFT_COUNT; i++) weftThreads[i].material.resolution.set(width, height)
    knotMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio()
  }

  function updatePointer(delta, t, width, height, snap) {
    const idle =
      touchOnly || !pointer.hasPosition || performance.now() - pointer.lastMove > IDLE_AFTER_MS
    let targetX
    let targetY
    if (idle) {
      // A slow Lissajous path, so the loom keeps breathing without a mouse.
      targetX = viewW * 0.36 * Math.sin(t * 0.21)
      targetY = viewH * 0.3 * Math.sin(t * 0.29 + 1.1)
    } else {
      targetX = (pointer.px / width - 0.5) * viewW
      targetY = (0.5 - pointer.py / height) * viewH
    }
    const amount = snap ? 1 : 1 - (1 - POINTER_EASE) ** (delta * 60)
    pointer.x += (targetX - pointer.x) * amount
    pointer.y += (targetY - pointer.y) * amount
  }

  function step({ delta, elapsed, still, camera, width, height }) {
    const resized = width !== lastWidth || height !== lastHeight
    if (resized) {
      layout(width, height, camera)
      lastWidth = width
      lastHeight = height
    }

    const t = still ? 0 : elapsed
    const bend = !still
    if (bend) updatePointer(delta, t, width, height, elapsed === delta)

    if (tween.progress < 1) {
      tween.progress = Math.min(1, tween.progress + (delta * 1000) / tween.duration)
      applyColors(tween.progress)
    }

    const radius = POINTER_RADIUS_PX * pxToWorld
    const spanX = viewW * OVERSCAN
    const spanY = viewH * OVERSCAN
    const gap = spanX / activeCount
    const top = spanY / 2
    const stepY = spanY / (WARP_POINTS - 1)

    // Warps: layered sine sway, then a smooth pull toward the pointer.
    for (let i = 0; i < WARP_COUNT; i += activeStep) {
      const warp = warps[i]
      const thread = warpThreads[i]
      const baseX = -spanX / 2 + (i / activeStep + 0.5 + warp.jitter) * gap
      const offset = i * WARP_POINTS
      for (let j = 0; j < WARP_POINTS; j++) {
        const y = top - j * stepY
        let x = baseX + warpSway(warp, y, t)
        if (bend) {
          const dx = pointer.x - x
          const dy = pointer.y - y
          x += dx * POINTER_PULL * falloff(Math.sqrt(dx * dx + dy * dy), radius)
        }
        warpX[offset + j] = x
        writePoint(thread.array, j, WARP_POINTS, x, y, 0)
      }
      thread.buffer.needsUpdate = true
    }

    // Wefts: drift up and down, pass over and under each warp, and bend toward the pointer.
    const left = -spanX / 2
    const stepX = spanX / (WEFT_POINTS - 1)
    for (let k = 0; k < WEFT_COUNT; k++) {
      const weft = wefts[k]
      const thread = weftThreads[k]
      const rowY = weft.row * viewH + weft.driftAmp * Math.sin(t * weft.driftSpeed + weft.driftPhase)
      weftRowY[k] = rowY

      // Where each visible warp crosses this row.
      const along = (top - rowY) / stepY
      const j0 = Math.min(WARP_POINTS - 2, Math.max(0, Math.floor(along)))
      const frac = along - j0
      const base = k * WARP_COUNT
      for (let a = 0; a < activeCount; a++) {
        const o = a * activeStep * WARP_POINTS + j0
        crossings[base + a] = warpX[o] + (warpX[o + 1] - warpX[o]) * frac
      }

      let a = 0
      for (let m = 0; m < WEFT_POINTS; m++) {
        const x = left + m * stepX
        let y = weftY(weft, rowY, x, t)
        if (bend) {
          const dx = pointer.x - x
          const dy = pointer.y - y
          y += dy * POINTER_PULL * falloff(Math.sqrt(dx * dx + dy * dy), radius)
        }
        while (a < activeCount - 2 && x > crossings[base + a + 1]) a++
        const c0 = crossings[base + a]
        const u = (x - c0) / (crossings[base + a + 1] - c0)
        // +depth over a warp, -depth under the next one, smoothly in between.
        const z = WEAVE_DEPTH * Math.cos(Math.PI * (u + a + weft.parity))
        writePoint(thread.array, m, WEFT_POINTS, x, y, z)
      }
      thread.buffer.needsUpdate = true
    }

    // Knots: sit on their crossings, pulse, brighten near the pointer, and flare in turn.
    if (!still && elapsed >= nextFlare) {
      const pick = Math.floor(random() * (flareIndex < 0 ? KNOT_COUNT : KNOT_COUNT - 1))
      flareIndex = flareIndex >= 0 && pick >= flareIndex ? pick + 1 : pick // never the same knot twice
      flareStart = elapsed
      nextFlare = elapsed + between(random, 2.8, 4.6)
    }
    const sinceFlare = elapsed - flareStart
    const flareLevel =
      flareIndex < 0 || still
        ? 0
        : sinceFlare < 0.3
          ? easeOutCubic(sinceFlare / 0.3)
          : Math.exp(-(sinceFlare - 0.3) * 2.2)

    for (let n = 0; n < KNOT_COUNT; n++) {
      const knot = knots[n]
      const weft = wefts[knot.weft]
      const x = crossings[knot.weft * WARP_COUNT + knot.warp / activeStep]
      let y = weftY(weft, weftRowY[knot.weft], x, t)
      let near = 0
      if (bend) {
        const dx = pointer.x - x
        const dy = pointer.y - y
        const distance = Math.sqrt(dx * dx + dy * dy)
        y += dy * POINTER_PULL * falloff(distance, radius)
        near = falloff(distance, radius * 1.5)
      }
      const pulse = still ? 0 : Math.sin(t * knot.speed + knot.phase)
      const flare = n === flareIndex ? flareLevel : 0
      knotPositions[n * 3] = x
      knotPositions[n * 3 + 1] = y
      knotPositions[n * 3 + 2] = WEAVE_DEPTH * 2
      knotGlows[n] = 0.72 + pulse * 0.16 + near * 0.6 + flare * 0.9
      knotSizes[n] = knot.size * (1 + pulse * 0.1 + near * 0.35 + flare * 1.1)
    }
    positionAttribute.needsUpdate = true
    sizeAttribute.needsUpdate = true
    glowAttribute.needsUpdate = true
  }

  // Pointer tracking (skipped for reduced motion, where the loom stays still).
  function updatePointerFromClient() {
    const rect = canvas.getBoundingClientRect()
    pointer.px = pointer.clientX - rect.left
    pointer.py = pointer.clientY - rect.top
  }
  function handlePointerMove(event) {
    if (event.pointerType === 'touch') return
    pointer.clientX = event.clientX
    pointer.clientY = event.clientY
    pointer.hasPosition = true
    pointer.lastMove = performance.now()
    updatePointerFromClient()
  }
  function handleScroll() {
    if (pointer.hasPosition) updatePointerFromClient()
  }
  function handlePointerOut(event) {
    if (!event.relatedTarget) pointer.lastMove = -Infinity // left the window: drift instead
  }
  if (!reducedMotion) {
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('scroll', handleScroll, { passive: true })
    document.addEventListener('pointerout', handlePointerOut)
  }

  ready = true

  const handle = {
    /** Blends the warps toward a cause's dye colour (hex), or back to the theme's tones (null). */
    setDye(hex) {
      const next = hex || null
      if (next === currentDye) return
      currentDye = next
      retarget(DYE_MS)
    },
    /** Swaps the palette: 'light' (indigo on khadi) or 'dark' (lavender with a marigold glow). */
    setTheme(nextTheme) {
      const next = nextTheme === 'dark' ? 'dark' : 'light'
      if (next === currentTheme) return
      currentTheme = next
      retarget(THEME_MS)
    },
    dispose() {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('scroll', handleScroll)
      document.removeEventListener('pointerout', handlePointerOut)
      stage.dispose()
      if (activeLoom === handle) activeLoom = null
    },
  }
  activeLoom = handle
  return handle
}

/** Dyes the warps of the loom on screen (hex), or restores its theme tones (null). */
export function setDye(hex) {
  activeLoom?.setDye(hex)
}
