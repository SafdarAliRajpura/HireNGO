// The theme switch, "indigo dip". Going to night, the page is dipped in an indigo vat: the
// night colours rise from the bottom behind a soft, gently sloshing dye line, and the dye
// creeps a little way up the threads ahead of it. Going to day, the cloth is lifted out and
// the dye drains away from the top. Built on the View Transitions API: the old page stays as
// a still snapshot while the new one shows through an animated mask. Without that API, or
// with reduced motion, the theme switches at once.

const DIP_MS = 1150
const LIFT_MS = 1000
const FRAMES = 36

let running = null
let latestCall = 0
// Built tiles by screen size and direction, so later switches start without redrawing them.
const plans = new Map()

const round = (value) => Math.round(value * 10) / 10
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Steady 0 to 1 values, so the dye line has the same shape every time. */
function seeded(index, salt) {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return value - Math.floor(value)
}

/**
 * One repeating tile of the mask, as an SVG data URL: opaque below a wavy dye line (above it when
 * flipped), with a soft edge and thin streaks where the dye wicks up the threads. The wave is
 * three sines whose periods divide the tile width, so neighbouring tiles join seamlessly.
 */
function dyeTile({ width, height, edge, amplitude, seed, flip }) {
  const base = edge * 0.62
  const surface = (x) => {
    const t = (x / width) * Math.PI * 2
    return (
      base +
      amplitude *
        (Math.sin(t + seed * 1.7) + 0.5 * Math.sin(2 * t + seed * 3.4) + 0.25 * Math.sin(3 * t + seed * 5.1))
    )
  }

  // Drawn a tile wider on each side, so the blur has neighbours at the tile's edges. Only the
  // band around the line is blurred (much cheaper to draw); a plain block fills below it.
  const band = Math.round(edge + 40)
  let body = `M${-width} ${band + 20}`
  for (let x = -width; x <= width * 2; x += 8) body += `L${x} ${round(surface(x))}`
  body += `L${width * 2} ${band + 20}Z`

  let streaks = ''
  for (let index = 0; index < 9; index += 1) {
    const x = 10 + seeded(index + seed * 10, 1) * (width - 20)
    const rise = 10 + seeded(index + seed * 10, 2) * edge * 0.3
    const thickness = 1.5 + seeded(index + seed * 10, 3) * 2.5
    const opacity = 0.35 + seeded(index + seed * 10, 4) * 0.55
    streaks += `<rect x="${round(x - thickness / 2)}" y="${round(surface(x) - rise)}" width="${round(thickness)}" height="${round(rise + 12)}" rx="${round(thickness / 2)}" opacity="${round(opacity)}"/>`
  }

  const flipTransform = flip ? ` transform="matrix(1 0 0 -1 0 ${height})"` : ''
  const region = `filterUnits="userSpaceOnUse" x="${-width}" y="-20" width="${width * 3}" height="${band + 20}"`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<defs><filter id="soft" ${region}><feGaussianBlur stdDeviation="${round(edge * 0.09)}"/></filter>` +
    `<filter id="fibre" ${region}><feGaussianBlur stdDeviation="0.8"/></filter></defs>` +
    `<g${flipTransform}><path d="${body}" filter="url(#soft)"/>` +
    `<rect x="0" y="${band - 10}" width="${width}" height="${height - band + 70}"/>` +
    `<g filter="url(#fibre)">${streaks}</g></g></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/** Resolves once the image is decoded (or failed), so the mask is ready for the first frame. */
function decode(src) {
  const image = new Image()
  image.src = src
  return image.decode().catch(() => {})
}

/**
 * Two dye tiles of different widths drifting in opposite directions, so the line between
 * them keeps changing shape like a liquid surface. Returns the two tile images, the CSS for
 * the new page's snapshot and the mask-position keyframes that carry the line across.
 */
function plan(toNight) {
  const width = window.innerWidth
  const height = window.innerHeight
  const edge = Math.round(clamp(height * 0.16, 100, 170))
  const tall = height + edge + 4
  const wideA = Math.round(clamp(width * 0.6, 300, 720))
  const wideB = Math.round(wideA * 0.71)
  const amplitude = clamp(wideA * 0.03, 9, 18)
  const flip = !toNight

  const tiles = [
    dyeTile({ width: wideA, height: tall, edge, amplitude, seed: 1, flip }),
    dyeTile({ width: wideB, height: tall, edge, amplitude: amplitude * 0.8, seed: 2, flip }),
  ]

  // Night: the tiles rise from below the screen until the line has passed the top.
  // Day: they come down from above until the line has passed the bottom.
  const from = toNight ? height : -tall
  const to = toNight ? -edge - 2 : 0
  const offset = toNight ? edge * 0.12 : -edge * 0.12
  const frames = Array.from({ length: FRAMES + 1 }, (_, index) => {
    const t = index / FRAMES
    const y = round(from + (to - from) * easeInOutCubic(t))
    const xA = round(-0.5 * wideA * t)
    const xB = round(0.4 * wideB * t)
    return `${xA}px ${y}px, ${xB}px ${round(y + offset * (1 - t))}px`
  })

  const css = `
    *, *::before, *::after { transition: none !important; }
    ::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
    ::view-transition-new(root) {
      mask-image: ${tiles.map((tile) => `url("${tile}")`).join(', ')};
      mask-size: ${wideA}px ${tall}px, ${wideB}px ${tall}px;
      mask-repeat: repeat-x;
      mask-position: ${frames[0]};
    }
    /* The needle cursor (NeedleCursor.jsx) keeps following the pointer: only its live view shows. */
    ::view-transition-group(needle-thread), ::view-transition-group(needle-dot),
    ::view-transition-new(needle-thread), ::view-transition-new(needle-dot) { animation: none; }
    ::view-transition-old(needle-thread), ::view-transition-old(needle-dot) { display: none; }`

  return { tiles, css, frames, duration: toNight ? DIP_MS : LIFT_MS }
}

/**
 * Switches to theme `next` ('light' or 'dark') with the indigo dip. apply() must put the new
 * theme on the page synchronously (it runs inside the view transition's update callback).
 * A second switch mid-way finishes the first one at once and starts afresh; one that comes
 * before the first has started replaces it.
 */
export function dipTheme(next, apply) {
  const call = ++latestCall
  running?.skipTransition()
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const unchanged = document.documentElement.dataset.theme === next
  if (reducedMotion || unchanged || typeof document.startViewTransition !== 'function') {
    apply()
    return
  }

  const toNight = next === 'dark'
  const key = `${window.innerWidth}x${window.innerHeight}:${toNight ? 'dip' : 'lift'}`
  if (!plans.has(key)) {
    const dip = plan(toNight)
    // Chrome paints a mask whose image is still loading as no mask at all, which would flash
    // the whole new theme for a frame, so the tiles are decoded before the first use.
    plans.set(key, { dip, ready: Promise.all(dip.tiles.map(decode)) })
  }
  const { dip, ready } = plans.get(key)
  ready.then(() => {
    if (call === latestCall) startDip(dip, apply)
  })
}

function startDip({ css, frames, duration }, apply) {
  // Live colour transitions are paused while the dip runs, so the new page shows its final
  // colours straight away; the style goes when the transition ends.
  const style = document.createElement('style')
  style.textContent = css
  document.head.appendChild(style)

  let transition
  try {
    transition = document.startViewTransition(apply)
  } catch {
    style.remove()
    apply()
    return
  }
  running = transition

  transition.ready
    .then(() => {
      document.documentElement.animate(
        { maskPosition: frames },
        // forwards: holds the last frame until the transition ends, instead of snapping back.
        { duration, easing: 'linear', fill: 'forwards', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})

  const cleanUp = () => {
    style.remove()
    if (running === transition) running = null
  }
  transition.finished.then(cleanUp, cleanUp)
}
