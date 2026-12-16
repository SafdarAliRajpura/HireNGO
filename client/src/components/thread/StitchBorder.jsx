import { useLayoutEffect, useRef, useState } from 'react'

/**
 * A dashed "stitch" outline drawn as an SVG rect over its parent.
 * The parent needs `relative` (and `group` for the hover run).
 * The stroke uses currentColor, so set the colour with a text-* class.
 *
 * inset: distance in px from the parent's edge (a sewn hem sits a few px inside).
 * radius: 'full' for pills, or the parent's corner radius in px (e.g. 24 for rounded-3xl).
 * run: whether the dashes run along on hover and keyboard focus.
 */
export default function StitchBorder({
  className = '',
  inset = 0,
  radius = 'full',
  strokeWidth = 1.5,
  dash = 6,
  run = true,
}) {
  const svgRef = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return undefined
    const apply = (width, height) =>
      setSize((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height },
      )
    const box = svg.getBoundingClientRect()
    apply(box.width, box.height)
    const observer = new ResizeObserver(([entry]) => {
      apply(entry.contentRect.width, entry.contentRect.height)
    })
    observer.observe(svg)
    return () => observer.disconnect()
  }, [])

  const half = strokeWidth / 2
  const width = Math.max(0, size.width - strokeWidth)
  const height = Math.max(0, size.height - strokeWidth)
  const maxRadius = Math.min(width, height) / 2
  const r = radius === 'full' ? maxRadius : Math.min(Math.max(0, radius - inset - half), maxRadius)

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none absolute ${className}`}
      style={{
        top: inset,
        left: inset,
        width: `calc(100% - ${inset * 2}px)`,
        height: `calc(100% - ${inset * 2}px)`,
        '--stitch-period': `${dash * 2}px`,
      }}
    >
      {width > 0 && height > 0 && (
        <rect
          x={half}
          y={half}
          width={width}
          height={height}
          rx={r}
          ry={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={`${dash} ${dash}`}
          strokeLinecap="round"
          className={
            run
              ? 'motion-safe:group-hover:animate-stitch-run motion-safe:group-focus-visible:animate-stitch-run'
              : undefined
          }
        />
      )}
    </svg>
  )
}
