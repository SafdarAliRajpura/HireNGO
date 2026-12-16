import { useId } from 'react'

// A plain-weave panel drawn in a fixed viewBox and scaled to cover its card (slice keeps
// the stroke widths even, so the pathLength draw stays exact).
const W = 320
const H = 280
const WARP_COUNT = 18
const WEFT_COUNT = 14
const WARP_WIDTH = 1.6
const WEFT_WIDTH = 2.6

const WARP_X = Array.from({ length: WARP_COUNT }, (_, i) => ((i + 0.5) * W) / WARP_COUNT)
const WEFT_Y = Array.from({ length: WEFT_COUNT }, (_, j) => ((j + 0.5) * H) / WEFT_COUNT)

// Where a weft dips under a warp: every second warp, shifted by one on each row.
const GAP_W = WARP_WIDTH + 3.2
const GAP_H = WEFT_WIDTH + 2
const GAPS = WEFT_Y.flatMap((y, j) =>
  WARP_X.filter((_, i) => (i + j) % 2 === 0).map((x) => ({ key: `${x}-${y}`, x, y })),
)

/**
 * The cloth behind an impact card. Warps are always there; wefts appear one by one,
 * each drawn left to right, as progress goes from 0 to 1 (fully woven at 1).
 * dye: thread colour (any CSS colour). The parent needs `relative` and `group`
 * (the cloth brightens on group hover).
 */
export default function WeavingCloth({ progress = 0, dye, className = '' }) {
  const maskId = `cloth-${useId().replace(/:/g, '')}`

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      style={{ '--dye': dye }}
      className={`pointer-events-none absolute inset-0 size-full rounded-3xl opacity-[0.18] transition-opacity duration-300 [--thread:var(--dye)] group-hover:opacity-30 motion-reduce:transition-none dark:opacity-25 dark:[--thread:color-mix(in_oklab,var(--dye)_60%,white)] dark:group-hover:opacity-40 ${className}`}
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <rect width={W} height={H} fill="white" />
          {GAPS.map(({ key, x, y }) => (
            <rect
              key={key}
              x={x - GAP_W / 2}
              y={y - GAP_H / 2}
              width={GAP_W}
              height={GAP_H}
              fill="black"
            />
          ))}
        </mask>
      </defs>

      <g style={{ stroke: 'var(--thread)' }} strokeOpacity={0.75} strokeWidth={WARP_WIDTH}>
        {WARP_X.map((x) => (
          <line key={x} x1={x} y1={0} x2={x} y2={H} />
        ))}
      </g>

      <g style={{ stroke: 'var(--thread)' }} strokeWidth={WEFT_WIDTH} mask={`url(#${maskId})`}>
        {WEFT_Y.map((y, j) => {
          const drawn = Math.min(1, Math.max(0, progress * WEFT_COUNT - j))
          return (
            <path
              key={y}
              d={`M0 ${y}H${W}`}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - drawn}
            />
          )
        })}
      </g>
    </svg>
  )
}
