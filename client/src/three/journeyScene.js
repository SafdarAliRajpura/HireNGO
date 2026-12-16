// The "How it works" journey: one marigold thread passes through the eye of a needle,
// twists together with a blue thread, weaves itself into a square of cloth and then blooms.
// Raw three.js on top of base.js. JourneyCanvas loads this module with a dynamic import,
// so it ships as its own lazy chunk.
//
// The page passes scroll progress p (0 to 1) through getProgress(), read once per frame.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Fog,
  Group,
  HemisphereLight,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NormalBlending,
  Points,
  Quaternion,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
} from 'three'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { categories } from '../data/categories.js'
import { createStage, easeOutCubic, getPalette, supportsWebGL } from './base.js'
import { STATION_COUNT, stationProgress } from './journeyStations.js'

const TAU = Math.PI * 2
const UP = new Vector3(0, 1, 0)
const Z_AXIS = new Vector3(0, 0, 1)

const PATH_SAMPLES = 1200 // evenly spaced points along the marigold thread (about 30 per unit)
const BLUE_SAMPLES = 460
const THREAD_WIDTH = 3 // px

// Station 1, Search: the eye of a needle, facing the thread as it arrives.
const RING_CENTRE = new Vector3(0, 0, 0)
const RING_AXIS = new Vector3(0.55, -0.12, -0.83).normalize()
const RING_RADIUS = 0.85
const RING_TUBE = 0.07
const RING_STRETCH = 1.55 // taller than wide, like a needle's eye

// Station 2, Match: a short double helix that tightens into a two-ply yarn.
const HELIX_AXIS = new Vector3(1, -0.3, -0.2).normalize()
const HELIX_LENGTH = 5
const HELIX_TURNS = 3.5
const HELIX_STEPS = 72
const HELIX_RADIUS = 0.42
const HELIX_TIGHT = 0.06
const BLUE_JOIN = 0.1 // where along the helix (0 to 1) the blue thread joins
const BLUE_SIDE = new Vector3(0, -1, 0.55).normalize() // the blue thread arrives from below, toward the viewer

// Station 3, Join: a square of cloth, facing the viewer.
const CLOTH_SIZE = 2.4
const CLOTH_TOP_LEFT = new Vector3(8, -2.4, -3.6)
const CLOTH_WARPS = 12
const CLOTH_ROWS = 7
const WEAVE_DEPTH = 0.05 // how far the thread rises over (or dips under) a warp
const SELVEDGE = 0.14 // the turns at each edge sit just outside the cloth

// Station 4, Impact: threads that radiate from the cloth like a flower.
const PETALS = 48
const PETAL_POINTS = 14
const PETAL_SEGMENTS = PETAL_POINTS - 1
const PETAL_ROOT = 0.14 // petals start just out from the centre
const PETAL_STAGGER = 0.3 // share of the station over which petal starts are spread
const BLOOM_SPIN = 0.1 // radians per second

// Camera: where it sits relative to what it looks at, keyed by station position s = p * 4.
// Each key also says how much the view leans toward the station's anchor instead of the tip.
const CAMERA_KEYS = [
  { s: 0, offset: [-1.7, 0.9, 6.2], lean: 0.3, anchor: 'ring' },
  { s: 0.7, offset: [-1.7, 0.9, 6.2], lean: 0.3, anchor: 'ring' },
  { s: 1.4, offset: [-0.4, 1.2, 7], lean: 0.5, anchor: 'helix' },
  { s: 2.2, offset: [0.2, 0.5, 6], lean: 0.75, anchor: 'cloth' },
  { s: 3, offset: [0.2, 0.5, 6.4], lean: 1, anchor: 'cloth' },
  { s: 4, offset: [0, 0.3, 9.8], lean: 1, anchor: 'cloth' },
]
const CAMERA_EASE = 0.08 // lerp factor per 60fps frame
const AHEAD_SAMPLES = 48 // the camera looks about half a helix turn ahead of the tip
const COMPACT_QUERY = '(max-width: 1023px)' // below lg the canvas sits behind the copy card
const COMPACT_LIFT = 0.15 // share of the height the subject moves up, clear of the card

// Colours on top of base.js's palette.
const EDUCATION_BLUE = categories.find((category) => category.id === 'education')?.dye ?? '#3b5bdb'
const PETAL_DYES = [null, ...categories.map((category) => category.dye)] // null = marigold
const TONES = {
  light: {
    ring: '#1b1f4b', // indigo
    lift: 0, // how far dyes are mixed toward white
    warpStrength: 0.55,
    weftStrength: 0.3,
    petalRoot: 0.3,
    knotMix: 0.25,
    ringGlow: 0.5,
    knotBlending: NormalBlending, // additive light vanishes on a pale background
  },
  dark: {
    ring: '#5c66d6', // lifted indigo, so the ring reads on indigo night
    lift: 0.3,
    warpStrength: 0.5,
    weftStrength: 0.28,
    petalRoot: 0.3,
    knotMix: 0.4,
    ringGlow: 0.45,
    knotBlending: AdditiveBlending,
  },
}

const KNOT_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aGlow;
  attribute vec3 aColor;
  uniform float uPixelRatio;
  varying float vGlow;
  varying vec3 vColor;

  void main() {
    vGlow = aGlow;
    vColor = aColor;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio;
  }
`

const KNOT_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  varying float vGlow;
  varying vec3 vColor;

  void main() {
    float shape = texture2D(uMap, gl_PointCoord).a;
    vec3 color = mix(vColor, vec3(1.0, 0.96, 0.86), shape * 0.35 * vGlow);
    gl_FragColor = vec4(color, clamp(shape * vGlow, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function mix(a, b, t) {
  return a + (b - a) * t
}

/** Progress through a station, half linear and half eased, with a short rest at each end. */
function stationEase(progress) {
  const t = clamp01((progress - 0.04) / 0.92)
  return (t + t * t * (3 - 2 * t)) / 2
}

/** Small seeded random generator, so the bloom looks the same on every visit. */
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

/** Two unit vectors at right angles to axis: v leans toward world up, u completes the set. */
function basisAround(axis) {
  const v = UP.clone().addScaledVector(axis, -UP.dot(axis)).normalize()
  const u = new Vector3().crossVectors(v, axis).normalize()
  return { u, v }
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

function createGlowTexture() {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.18, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.26, 'rgba(255, 255, 255, 0.5)')
  gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.12)')
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  return new CanvasTexture(canvas)
}

/** Index of the sample nearest to target, searching from `from` onward. */
function nearestIndex(samples, target, from = 0) {
  let best = from
  let bestDistance = Infinity
  for (let i = from; i < samples.length; i++) {
    const distance = samples[i].distanceToSquared(target)
    if (distance < bestDistance) {
      bestDistance = distance
      best = i
    }
  }
  return best
}

function sampleCurve(controlPoints, count) {
  const curve = new CatmullRomCurve3(controlPoints, false, 'centripetal')
  curve.arcLengthDivisions = count * 6 // fine enough for even spacing through tight turns
  return curve.getSpacedPoints(count - 1)
}

/**
 * Builds the two thread paths and the landmarks along them, once, when the scene starts.
 * Everything the frame loop needs is precomputed here.
 */
function buildJourney() {
  const ring = basisAround(RING_AXIS)
  const helix = basisAround(HELIX_AXIS)
  const rowGap = CLOTH_SIZE / CLOTH_ROWS
  const warpGap = CLOTH_SIZE / CLOTH_WARPS
  const left = CLOTH_TOP_LEFT.x
  const right = left + CLOTH_SIZE
  const top = CLOTH_TOP_LEFT.y
  const clothZ = CLOTH_TOP_LEFT.z
  const clothCentre = new Vector3(left + CLOTH_SIZE / 2, top - CLOTH_SIZE / 2, clothZ)

  // The yarn ends just above and left of the first row; the helix runs back from there.
  const entry = new Vector3(left - 0.5, top + 0.1, clothZ)
  const helixStart = entry.clone().addScaledVector(HELIX_AXIS, -HELIX_LENGTH)
  const helixMid = helixStart.clone().addScaledVector(HELIX_AXIS, HELIX_LENGTH / 2)

  // Turn the blue thread's arrival side into a phase, so it joins exactly where it arrives.
  const blueTurnAtJoin = HELIX_TURNS * TAU * BLUE_JOIN
  const bluePhase = Math.atan2(BLUE_SIDE.dot(helix.v), BLUE_SIDE.dot(helix.u)) - blueTurnAtJoin
  const marigoldPhase = bluePhase + Math.PI

  function helixPoint(s, phase, radius) {
    const angle = phase + HELIX_TURNS * TAU * s
    return helixStart
      .clone()
      .addScaledVector(HELIX_AXIS, s * HELIX_LENGTH)
      .addScaledVector(helix.u, Math.cos(angle) * radius)
      .addScaledVector(helix.v, Math.sin(angle) * radius)
  }
  // Wide in the middle, tight (a two-ply yarn) by the cloth.
  const twistRadius = (s) => mix(HELIX_RADIUS, HELIX_TIGHT, smoothstep(0.55, 1, s))
  // The marigold thread arrives along the axis and spirals out from it.
  const marigoldRadius = (s) => twistRadius(s) * smoothstep(0, 0.14, s)

  const onRingAxis = (distance, sideways = 0, lift = 0) =>
    RING_CENTRE.clone()
      .addScaledVector(RING_AXIS, distance)
      .addScaledVector(ring.u, sideways)
      .addScaledVector(ring.v, lift)

  // Marigold path. Lead-in from near the viewer, straight through the eye of the needle.
  const marigold = [
    onRingAxis(-6.5, -0.9, 1),
    onRingAxis(-4.6, -0.4, 0.5),
    onRingAxis(-3, -0.1, 0.15),
    onRingAxis(-1.8),
    onRingAxis(-0.9),
    onRingAxis(0),
    onRingAxis(0.9),
    onRingAxis(1.7),
    // Turn toward the twist and arrive along its axis.
    helixStart.clone().addScaledVector(HELIX_AXIS, -1.3),
    helixStart.clone().addScaledVector(HELIX_AXIS, -0.6),
  ]
  for (let i = 0; i <= HELIX_STEPS; i++) {
    const s = i / HELIX_STEPS
    marigold.push(helixPoint(s, marigoldPhase, marigoldRadius(s)))
  }

  // Into the cloth: rows back and forth, over one warp and under the next.
  for (let row = 0; row < CLOTH_ROWS; row++) {
    const y = top - (row + 0.5) * rowGap
    const forward = row % 2 === 0
    marigold.push(new Vector3(forward ? left - SELVEDGE : right + SELVEDGE, y, clothZ))
    for (let step = 0; step <= CLOTH_WARPS * 2; step++) {
      const m = forward ? step : CLOTH_WARPS * 2 - step
      const x = left + (m * warpGap) / 2
      let z = clothZ
      if (m % 2 === 1) {
        const warp = (m - 1) / 2
        z += (warp + row) % 2 === 0 ? WEAVE_DEPTH : -WEAVE_DEPTH
      }
      marigold.push(new Vector3(x, y, z))
    }
    const edge = forward ? right + SELVEDGE : left - SELVEDGE
    marigold.push(new Vector3(edge, y, clothZ))
    if (row < CLOTH_ROWS - 1) {
      // A round turn just outside the edge, down to the next row.
      const radius = rowGap / 2
      const outward = forward ? 1 : -1
      for (const angle of [Math.PI / 4, 0, -Math.PI / 4]) {
        marigold.push(
          new Vector3(edge + outward * radius * Math.cos(angle), y - radius + radius * Math.sin(angle), clothZ),
        )
      }
    }
  }

  // Blue path: sweeps in from the side, then follows the opposite phase of the twist.
  const joinRadial = helix.u
    .clone()
    .multiplyScalar(Math.cos(bluePhase + blueTurnAtJoin))
    .addScaledVector(helix.v, Math.sin(bluePhase + blueTurnAtJoin))
  const joinAlong = BLUE_JOIN * HELIX_LENGTH
  const blue = [
    helixStart.clone().addScaledVector(HELIX_AXIS, joinAlong - 1.8).addScaledVector(joinRadial, 3.2),
    helixStart.clone().addScaledVector(HELIX_AXIS, joinAlong - 1).addScaledVector(joinRadial, 2),
    helixStart.clone().addScaledVector(HELIX_AXIS, joinAlong - 0.45).addScaledVector(joinRadial, 1.15),
  ]
  const blueSteps = Math.round(HELIX_STEPS * (1 - BLUE_JOIN))
  for (let i = 0; i <= blueSteps; i++) {
    const s = BLUE_JOIN + (i / blueSteps) * (1 - BLUE_JOIN)
    blue.push(helixPoint(s, bluePhase, twistRadius(s)))
  }

  const marigoldSamples = sampleCurve(marigold, PATH_SAMPLES)
  const blueSamples = sampleCurve(blue, BLUE_SAMPLES)

  // Landmarks, as sample indices along each thread.
  const ringIndex = nearestIndex(marigoldSamples, RING_CENTRE)
  const marks = {
    start: nearestIndex(marigoldSamples, onRingAxis(-2.1)),
    ring: ringIndex,
    afterRing: nearestIndex(marigoldSamples, onRingAxis(1.2), ringIndex),
  }
  marks.join = nearestIndex(
    marigoldSamples,
    helixPoint(BLUE_JOIN, marigoldPhase, marigoldRadius(BLUE_JOIN)),
    marks.afterRing,
  )
  marks.entry = nearestIndex(marigoldSamples, helixPoint(1, marigoldPhase, HELIX_TIGHT), marks.join)
  marks.end = PATH_SAMPLES - 1
  const blueMarks = {
    join: nearestIndex(blueSamples, helixPoint(BLUE_JOIN, bluePhase, HELIX_RADIUS)),
    end: BLUE_SAMPLES - 1,
  }

  // The loom the thread weaves into: straight warps, and quiet wefts between the marigold rows.
  const warps = []
  for (let w = 0; w < CLOTH_WARPS; w++) {
    const x = left + (w + 0.5) * warpGap
    warps.push([x, top + 0.2, clothZ, x, top - CLOTH_SIZE - 0.2, clothZ])
  }
  const wefts = []
  for (let row = 0; row <= CLOTH_ROWS; row++) {
    const y = top - row * rowGap
    const points = []
    for (let m = 0; m <= CLOTH_WARPS * 2; m++) {
      let z = clothZ
      if (m % 2 === 1) z += ((m - 1) / 2 + row) % 2 === 0 ? -WEAVE_DEPTH : WEAVE_DEPTH
      const x = m === 0 ? left - 0.04 : m === CLOTH_WARPS * 2 ? right + 0.04 : left + (m * warpGap) / 2
      points.push(x, y, z)
    }
    wefts.push(points)
  }

  return {
    marigoldSamples,
    blueSamples,
    marks,
    blueMarks,
    warps,
    wefts,
    anchors: { ring: RING_CENTRE.clone(), helix: helixMid, cloth: clothCentre },
    clothCentre,
  }
}

function toPositions(samples) {
  const positions = new Float32Array(samples.length * 3)
  samples.forEach((point, index) => point.toArray(positions, index * 3))
  return positions
}

function createLine(parent, positions, width) {
  const geometry = new LineGeometry()
  geometry.setPositions(positions)
  const material = new LineMaterial({ linewidth: width, worldUnits: false })
  material.toneMapped = false
  material.fog = true
  const line = new Line2(geometry, material)
  line.frustumCulled = false
  parent.add(line)
  return { line, geometry, material }
}

/** A thread that is revealed from its start up to a (fractional) sample index. */
function createRevealThread(parent, samples, width) {
  const positions = toPositions(samples)
  const thread = createLine(parent, positions, width)
  const buffer = thread.geometry.attributes.instanceStart.data
  buffer.setUsage(DynamicDrawUsage)
  return { ...thread, buffer, array: buffer.array, positions, count: samples.length, tip: -1, partial: -1 }
}

// LineGeometry stores segments as (start, end) pairs: segment k ends at offset 6k + 3.
function revealTo(thread, tip) {
  const last = thread.count - 1
  const t = Math.min(last, Math.max(0, tip))
  if (t === thread.tip) return
  thread.tip = t
  const k = Math.min(last - 1, Math.floor(t))
  const fraction = t - k
  const { array, positions } = thread

  // Restore the segment that was cut short last time.
  if (thread.partial >= 0 && thread.partial !== k) {
    const offset = thread.partial * 6 + 3
    const source = (thread.partial + 1) * 3
    array[offset] = positions[source]
    array[offset + 1] = positions[source + 1]
    array[offset + 2] = positions[source + 2]
  }
  const offset = k * 6 + 3
  const a = k * 3
  const b = a + 3
  array[offset] = mix(positions[a], positions[b], fraction)
  array[offset + 1] = mix(positions[a + 1], positions[b + 1], fraction)
  array[offset + 2] = mix(positions[a + 2], positions[b + 2], fraction)
  thread.partial = k

  thread.geometry.instanceCount = fraction > 1e-4 ? k + 1 : k
  thread.line.visible = t > 0
  thread.buffer.needsUpdate = true
}

/** Writes the point at a fractional sample index into `into`. */
function pointAt(thread, index, into) {
  const last = thread.count - 1
  const t = Math.min(last, Math.max(0, index))
  const k = Math.min(last - 1, Math.floor(t))
  const fraction = t - k
  const { positions } = thread
  const a = k * 3
  const b = a + 3
  return into.set(
    mix(positions[a], positions[b], fraction),
    mix(positions[a + 1], positions[b + 1], fraction),
    mix(positions[a + 2], positions[b + 2], fraction),
  )
}

function createPetals(random) {
  return Array.from({ length: PETALS }, (_, index) => ({
    angle: (index / PETALS) * TAU + (random() - 0.5) * 0.06,
    length: (index % 2 === 0 ? 2.3 : 1.55) + random() * 0.3, // long and short petals in turn
    lift: index % 2 === 0 ? mix(0.25, 0.4, random()) : mix(0.5, 0.65, random()), // opens like a cup
    curl: mix(0.45, 0.6, random()), // all one way, so the bloom swirls
    delay: random() * PETAL_STAGGER,
    dye: PETAL_DYES[index % PETAL_DYES.length],
    knotSize: mix(14, 20, random()),
    phase: random() * TAU,
    speed: mix(1.4, 2.2, random()),
    grow: 0,
  }))
}

/**
 * Starts the journey on a canvas sized by CSS. Returns null when WebGL is unavailable, so
 * the caller keeps its static poster. Otherwise returns { setTheme, dispose }.
 *
 * theme: 'light' or 'dark'. getProgress(): the scroll progress p (0 to 1), read every frame.
 * onError(error): called once if a frame throws; the caller should dispose and fall back.
 */
export function createJourney(canvas, { theme = 'light', getProgress, onError } = {}) {
  if (!supportsWebGL()) return null

  const journey = buildJourney()
  const { marks, blueMarks } = journey
  const petals = createPetals(seededRandom(20261216))

  let currentTheme = theme === 'dark' ? 'dark' : 'light'
  let failed = false
  let ready = false
  let lastWidth = 0
  let lastHeight = 0
  let lastProgress = -1
  let distanceScale = 1
  let cameraReady = false
  let bloomGrow = -1

  // Scratch objects for the frame loop, allocated once.
  const tipPoint = new Vector3()
  const aheadPoint = new Vector3()
  const focus = new Vector3()
  const anchor = new Vector3()
  const offset = new Vector3()
  const desired = new Vector3()
  const cameraPosition = new Vector3()
  const cameraTarget = new Vector3()
  const spin = new Quaternion()
  const color = new Color()
  const rootColor = new Color()
  const tipColor = new Color()
  const ringColor = new Color()
  const ringLit = new Color()
  const keyOffsets = CAMERA_KEYS.map((key) => new Vector3(...key.offset))
  const keyAnchors = CAMERA_KEYS.map((key) => journey.anchors[key.anchor])

  const stage = createStage(canvas, {
    reducedMotion: false, // the page shows a plain card list instead of this scene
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

  scene.fog = new Fog(0xffffff, 8, 20)
  const hemisphere = new HemisphereLight(0xffffff, 0xffffff, 1.4)
  const sun = new DirectionalLight(0xffffff, 1.8)
  sun.position.set(4, 6, 8)
  scene.add(hemisphere, sun)

  // Station 1: the ring. It turns about its own axis as the thread passes through.
  const ringMaterial = new MeshStandardMaterial({ roughness: 0.38, metalness: 0.3 })
  const ring = new Mesh(new TorusGeometry(RING_RADIUS, RING_TUBE, 20, 120), ringMaterial)
  const ringBasis = basisAround(RING_AXIS)
  const ringRest = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(ringBasis.u, ringBasis.v, RING_AXIS),
  )
  ring.position.copy(RING_CENTRE)
  ring.quaternion.copy(ringRest)
  ring.scale.set(1, RING_STRETCH, 1)
  scene.add(ring)

  // The two threads.
  const marigold = createRevealThread(scene, journey.marigoldSamples, THREAD_WIDTH)
  const blue = createRevealThread(scene, journey.blueSamples, THREAD_WIDTH)
  marigold.line.renderOrder = 1

  // Station 3: the cloth's warps and quiet wefts.
  const warpLines = journey.warps.map((points) => createLine(scene, points, 1.5))
  const weftLines = journey.wefts.map((points) => createLine(scene, points, 1.2))

  // Station 4: the bloom, one LineSegments2 for every petal, with knots at the tips.
  const bloom = new Group()
  bloom.position.copy(journey.clothCentre)
  bloom.position.z += 0.08
  bloom.visible = false
  scene.add(bloom)

  const petalGeometry = new LineSegmentsGeometry()
  petalGeometry.setPositions(new Float32Array(PETALS * PETAL_SEGMENTS * 6))
  petalGeometry.setColors(new Float32Array(PETALS * PETAL_SEGMENTS * 6))
  const petalBuffer = petalGeometry.attributes.instanceStart.data
  petalBuffer.setUsage(DynamicDrawUsage)
  const petalColors = petalGeometry.attributes.instanceColorStart.data
  const petalMaterial = new LineMaterial({ linewidth: 1.6, vertexColors: true, worldUnits: false })
  petalMaterial.toneMapped = false
  petalMaterial.fog = true
  const petalLines = new LineSegments2(petalGeometry, petalMaterial)
  petalLines.frustumCulled = false
  bloom.add(petalLines)

  const knotPositions = new Float32Array(PETALS * 3)
  const knotSizes = new Float32Array(PETALS)
  const knotGlows = new Float32Array(PETALS)
  const knotColors = new Float32Array(PETALS * 3)
  const knotGeometry = new BufferGeometry()
  const knotPositionAttribute = new BufferAttribute(knotPositions, 3).setUsage(DynamicDrawUsage)
  const knotSizeAttribute = new BufferAttribute(knotSizes, 1).setUsage(DynamicDrawUsage)
  const knotGlowAttribute = new BufferAttribute(knotGlows, 1).setUsage(DynamicDrawUsage)
  const knotColorAttribute = new BufferAttribute(knotColors, 3)
  knotGeometry.setAttribute('position', knotPositionAttribute)
  knotGeometry.setAttribute('aSize', knotSizeAttribute)
  knotGeometry.setAttribute('aGlow', knotGlowAttribute)
  knotGeometry.setAttribute('aColor', knotColorAttribute)
  const knotMaterial = new ShaderMaterial({
    uniforms: {
      uMap: { value: createGlowTexture() },
      uPixelRatio: { value: 1 },
    },
    vertexShader: KNOT_VERTEX,
    fragmentShader: KNOT_FRAGMENT,
    transparent: true,
    depthWrite: false,
  })
  knotMaterial.toneMapped = false
  const knots = new Points(knotGeometry, knotMaterial)
  knots.frustumCulled = false
  knots.renderOrder = 2
  bloom.add(knots)

  const lineMaterials = [
    marigold.material,
    blue.material,
    petalMaterial,
    ...warpLines.map((line) => line.material),
    ...weftLines.map((line) => line.material),
  ]

  function applyTheme() {
    const palette = getPalette(currentTheme)
    const tones = TONES[currentTheme]
    scene.fog.color.set(palette.background)
    hemisphere.groundColor.set(palette.background)
    marigold.material.color.set(palette.accent)
    mixHex(blue.material.color, palette.background, EDUCATION_BLUE, 1, tones.lift)
    ringColor.set(tones.ring)
    ringLit.set(palette.accent)
    ringMaterial.emissive.set(palette.accent)
    for (const { material } of warpLines) {
      mixHex(material.color, palette.background, palette.threadMuted, tones.warpStrength)
    }
    for (const { material } of weftLines) {
      mixHex(material.color, palette.background, palette.threadMuted, tones.weftStrength)
    }

    // Petals fade from a quiet root to their full dye at the tip.
    const colors = petalColors.array
    petals.forEach((petal, i) => {
      const dye = petal.dye ?? palette.accent
      mixHex(rootColor, palette.background, dye, tones.petalRoot, tones.lift)
      mixHex(tipColor, palette.background, dye, 1, tones.lift)
      for (let j = 0; j < PETAL_SEGMENTS; j++) {
        const at = (i * PETAL_SEGMENTS + j) * 6
        color.lerpColors(rootColor, tipColor, (j / PETAL_SEGMENTS) ** 0.8)
        color.toArray(colors, at)
        color.lerpColors(rootColor, tipColor, ((j + 1) / PETAL_SEGMENTS) ** 0.8)
        color.toArray(colors, at + 3)
      }
      mixHex(color, dye, palette.glow, tones.knotMix, tones.lift)
      color.toArray(knotColors, i * 3)
    })
    petalColors.needsUpdate = true
    knotColorAttribute.needsUpdate = true
    knotMaterial.blending = tones.knotBlending
  }
  applyTheme()

  function layout(width, height, camera) {
    const aspect = width / height
    // Narrow canvases move the camera back so each station still fits across.
    distanceScale = aspect >= 1.1 ? 1 : Math.min(2.5, 1.1 / aspect)
    const compact = window.matchMedia?.(COMPACT_QUERY).matches ?? false
    camera.setViewOffset(width, height, 0, compact ? height * COMPACT_LIFT : 0, width, height)
    for (const material of lineMaterials) material.resolution.set(width, height)
    knotMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio()
  }

  function updateBloom(grow, elapsed) {
    if (grow !== bloomGrow) {
      bloomGrow = grow
      bloom.visible = grow > 0.001
      const array = petalBuffer.array
      petals.forEach((petal, i) => {
        const g = easeOutCubic(clamp01((grow - petal.delay) / (1 - PETAL_STAGGER)))
        petal.grow = g
        const length = petal.length * g
        const cosLift = Math.cos(petal.lift)
        const sinLift = Math.sin(petal.lift)
        let px = Math.cos(petal.angle) * PETAL_ROOT * cosLift
        let py = Math.sin(petal.angle) * PETAL_ROOT * cosLift
        let pz = 0
        for (let j = 1; j < PETAL_POINTS; j++) {
          const t = j / PETAL_SEGMENTS
          const reach = PETAL_ROOT + length * t
          const angle = petal.angle + petal.curl * t * g
          const x = Math.cos(angle) * reach * cosLift
          const y = Math.sin(angle) * reach * cosLift
          const z = reach * sinLift * (1 - 0.4 * t)
          const at = (i * PETAL_SEGMENTS + j - 1) * 6
          array[at] = px
          array[at + 1] = py
          array[at + 2] = pz
          array[at + 3] = x
          array[at + 4] = y
          array[at + 5] = z
          px = x
          py = y
          pz = z
        }
        knotPositions[i * 3] = px
        knotPositions[i * 3 + 1] = py
        knotPositions[i * 3 + 2] = pz
      })
      petalBuffer.needsUpdate = true
      knotPositionAttribute.needsUpdate = true
    }
    if (!bloom.visible) return

    // Knots light up as their petal finishes, then breathe; the whole bloom turns slowly.
    for (let i = 0; i < PETALS; i++) {
      const petal = petals[i]
      const lit = smoothstep(0.7, 1, petal.grow)
      const breath = 1 + Math.sin(elapsed * petal.speed + petal.phase) * 0.12
      knotGlows[i] = lit * breath
      knotSizes[i] = petal.knotSize * (0.4 + 0.6 * lit) * breath
    }
    knotGlowAttribute.needsUpdate = true
    knotSizeAttribute.needsUpdate = true
    bloom.rotation.z = elapsed * BLOOM_SPIN
  }

  /** Moves the threads, the ring and the bloom to scroll progress p. */
  function updateStory(p) {
    // Each station eases in and out of its slice, so the thread rests briefly between steps.
    const e0 = stationEase(stationProgress(p, 0))
    const e1 = stationEase(stationProgress(p, 1))
    const e2 = stationEase(stationProgress(p, 2))

    // Station 2: the marigold reaches the join while the blue sweeps in, then both twist.
    const reachJoin = clamp01(e1 / 0.25)
    const blueArrive = clamp01(e1 / 0.3)
    const twist = clamp01((e1 - 0.3) / 0.7)

    const tip =
      marks.start +
      (marks.afterRing - marks.start) * e0 +
      (marks.join - marks.afterRing) * reachJoin +
      (marks.entry - marks.join) * twist +
      (marks.end - marks.entry) * e2
    revealTo(marigold, tip)
    revealTo(blue, blueMarks.join * blueArrive + (blueMarks.end - blueMarks.join) * twist)

    // The ring glows while the thread is inside it and turns once as it passes.
    const fromRing = tip - marks.ring
    const glow = Math.exp(-((fromRing / 28) ** 2))
    ringMaterial.color.lerpColors(ringColor, ringLit, glow * 0.7) // warms toward marigold
    ringMaterial.emissiveIntensity = glow * TONES[currentTheme].ringGlow
    spin.setFromAxisAngle(Z_AXIS, TAU * smoothstep(-50, 50, fromRing))
    ring.quaternion.multiplyQuaternions(ringRest, spin)
    ring.scale.set(1 + glow * 0.04, RING_STRETCH * (1 + glow * 0.04), 1)

    return tip
  }

  let tipIndex = 0

  function updateCamera(p, delta, camera) {
    // Blend the camera keys by station position.
    const s = p * STATION_COUNT
    let k = 0
    while (k < CAMERA_KEYS.length - 2 && s > CAMERA_KEYS[k + 1].s) k++
    const from = CAMERA_KEYS[k]
    const to = CAMERA_KEYS[k + 1]
    const f = smoothstep(from.s, to.s, s)
    offset.lerpVectors(keyOffsets[k], keyOffsets[k + 1], f).multiplyScalar(distanceScale)
    anchor.lerpVectors(keyAnchors[k], keyAnchors[k + 1], f)
    const lean = mix(from.lean, to.lean, f)

    // Look a little ahead of the tip, leaning toward the station.
    pointAt(marigold, tipIndex, tipPoint)
    pointAt(marigold, tipIndex + AHEAD_SAMPLES, aheadPoint)
    focus.lerpVectors(tipPoint, aheadPoint, 0.5).lerp(anchor, lean)
    desired.copy(focus).add(offset)

    if (!cameraReady) {
      cameraPosition.copy(desired)
      cameraTarget.copy(focus)
      cameraReady = true
    } else {
      const amount = 1 - (1 - CAMERA_EASE) ** (delta * 60)
      cameraPosition.lerp(desired, amount)
      cameraTarget.lerp(focus, amount)
    }
    camera.position.copy(cameraPosition)
    camera.lookAt(cameraTarget)

    // Fog starts just behind what the camera looks at, so the next station waits in the haze.
    const distance = cameraPosition.distanceTo(cameraTarget)
    scene.fog.near = distance - 1.5
    scene.fog.far = distance + 12
  }

  function step({ delta, elapsed, camera, width, height }) {
    if (width !== lastWidth || height !== lastHeight) {
      layout(width, height, camera)
      lastWidth = width
      lastHeight = height
    }

    const p = clamp01(Number(getProgress?.()) || 0)
    if (p !== lastProgress) {
      lastProgress = p
      tipIndex = updateStory(p)
    }
    updateBloom(smoothstep(0.05, 0.85, stationProgress(p, 3)), elapsed)
    updateCamera(p, delta, camera)
  }

  ready = true

  return {
    /** Swaps the palette: 'light' (indigo and marigold on khadi) or 'dark' (on indigo night). */
    setTheme(nextTheme) {
      const next = nextTheme === 'dark' ? 'dark' : 'light'
      if (next === currentTheme) return
      currentTheme = next
      applyTheme()
      lastProgress = -1 // refresh the ring glow strength
    },
    dispose() {
      stage.dispose()
    },
  }
}
