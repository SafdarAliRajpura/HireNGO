import { useId } from 'react'
import { KNOT_COUNT, WARP_COUNT, WEFT_ROWS, knotCrossings } from '../../three/loomLayout.js'

// A still drawing of the hero loom, shown before the 3D scene loads and whenever WebGL is
// unavailable. Geometry is worked out once, at module load.
const W = 1200
const H = 800
const GAP = W / WARP_COUNT

/** Repeatable pseudo-random number from 0 to 1 for an index. */
function noise(n) {
  const value = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

const WARPS = Array.from({ length: WARP_COUNT }, (_, index) => {
  const x = (index + 0.5 + (noise(index) - 0.5) * 0.36) * GAP
  const bow = (noise(index + 40) - 0.5) * 22
  return {
    x,
    bow,
    d: `M${x} -20C${x + bow} ${H / 3} ${x - bow} ${(2 * H) / 3} ${x} ${H + 20}`,
    opacity: 0.32 + noise(index + 80) * 0.3,
    width: 1.5 + noise(index + 120),
  }
})

const WEFTS = WEFT_ROWS.map((row, index) => {
  const y = H * (0.5 - row)
  const wave = (noise(index + 200) - 0.5) * 24
  return { y, wave, d: `M-20 ${y}C${W * 0.35} ${y - wave} ${W * 0.65} ${y + wave} ${W + 20} ${y}` }
})

/** Point on a cubic curve whose end points are a and d and control points b and c. */
function cubic(t, a, b, c, d) {
  const u = 1 - t
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
}

function warpXAt(warp, y) {
  return cubic((y + 20) / (H + 40), warp.x, warp.x + warp.bow, warp.x - warp.bow, warp.x)
}

function weftYAt(weft, x) {
  return cubic((x + 20) / (W + 40), weft.y, weft.y - weft.wave, weft.y + weft.wave, weft.y)
}

// Where a warp passes over a weft, a short warp segment is drawn on top of the weft.
const OVERS = WEFTS.flatMap((weft, k) =>
  WARPS.flatMap((warp, i) => {
    if ((i + k) % 2 === 0) return []
    const y = weftYAt(weft, warp.x)
    return [{ key: `${i}-${k}`, x1: warpXAt(warp, y - 8), y1: y - 8, x2: warpXAt(warp, y + 8), y2: y + 8, warp }]
  }),
)

const KNOTS = knotCrossings(Array.from({ length: KNOT_COUNT }, (_, index) => noise(index + 300))).map(
  ({ warp, weft }) => {
    const x = warpXAt(WARPS[warp], WEFTS[weft].y)
    return { key: `${warp}-${weft}`, x, y: weftYAt(WEFTS[weft], x) }
  },
)

/**
 * dye: a cause colour for the warps, or null for the theme's own tones.
 * Colours come from the theme variables, so it follows day and night.
 */
export default function LoomFallback({ dye = null, className = '' }) {
  const glowId = `loom-glow-${useId().replace(/:/g, '')}`
  const warpStroke = dye ? { stroke: dye } : undefined

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none ${className}`}
      fill="none"
    >
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0" style={{ stopColor: 'var(--accent)', stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      <g
        className="stroke-fg-muted transition-[stroke] duration-600 motion-reduce:transition-none"
        style={warpStroke}
      >
        {WARPS.map((warp) => (
          <path
            key={warp.x}
            d={warp.d}
            strokeWidth={warp.width}
            strokeOpacity={warp.opacity}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>

      <g className="stroke-accent" strokeOpacity={0.85} strokeWidth={2.25} strokeLinecap="round">
        {WEFTS.map((weft) => (
          <path key={weft.y} d={weft.d} vectorEffect="non-scaling-stroke" />
        ))}
      </g>

      {/* Over-crossings: knock the weft out with the background, then lay the warp on top. */}
      <g strokeLinecap="round">
        {OVERS.map(({ key, x1, y1, x2, y2 }) => (
          <line key={`bg-${key}`} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-bg" strokeWidth={6} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g
        className="stroke-fg-muted transition-[stroke] duration-600 motion-reduce:transition-none"
        style={warpStroke}
        strokeLinecap="round"
      >
        {OVERS.map(({ key, x1, y1, x2, y2, warp }) => (
          <line
            key={key}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeWidth={warp.width}
            strokeOpacity={warp.opacity}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>

      <g>
        {KNOTS.map((knot) => (
          <g key={knot.key}>
            <circle cx={knot.x} cy={knot.y} r={12} fill={`url(#${glowId})`} />
            <circle cx={knot.x} cy={knot.y} r={3.5} className="fill-accent" />
          </g>
        ))}
      </g>
    </svg>
  )
}
