import { useId } from 'react'

/**
 * A plain-weave background: warp (vertical) and weft (horizontal) threads that pass
 * over and under each other. Fills its nearest positioned parent.
 *
 * color: warp colour (any CSS colour, including var(--fg)); defaults to currentColor.
 * weftColor: weft colour; defaults to color.
 * density: higher is a tighter weave (1 = a 16px cell).
 * opacity: 0 to 1.
 */
export default function WovenPattern({
  color = 'currentColor',
  weftColor,
  density = 1,
  opacity = 0.15,
  className = '',
}) {
  const patternId = `weave-${useId().replace(/:/g, '')}`
  const cell = 16 / Math.max(0.25, density)
  const tile = cell * 2
  const thread = cell * 0.38
  const gap = thread / 2 + cell * 0.1
  const a = cell / 2
  const b = cell * 1.5

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      style={{ opacity }}
    >
      <defs>
        <pattern id={patternId} width={tile} height={tile} patternUnits="userSpaceOnUse">
          {/* Weft rows, each with a gap where it dips under a warp. */}
          <g style={{ stroke: weftColor ?? color }} strokeWidth={thread} fill="none">
            <path d={`M0 ${a}H${b - gap}M${b + gap} ${a}H${tile}`} />
            <path d={`M0 ${b}H${a - gap}M${a + gap} ${b}H${tile}`} />
          </g>
          {/* Warp columns, each with a gap where it dips under a weft. */}
          <g style={{ stroke: color }} strokeWidth={thread} fill="none">
            <path d={`M${a} 0V${a - gap}M${a} ${a + gap}V${tile}`} />
            <path d={`M${b} 0V${b - gap}M${b} ${b + gap}V${tile}`} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  )
}
