import { useId } from 'react'
import { site } from '../../data/site.js'
import { WARP_LEFT, WARP_RIGHT, WEFT } from './logoMark.js'

// The weft draws itself on hover and focus; with `redraw` it draws once when the logo mounts.
const WEFT_HOVER = 'motion-safe:group-hover:animate-weft-draw motion-safe:group-focus-visible:animate-weft-draw'
const WEFT_REDRAW = 'motion-safe:animate-weft-redraw'

export default function Logo({ showWordmark = true, redraw = false, className = '' }) {
  const id = useId().replace(/:/g, '')
  const warpMaskId = `logo-warp-${id}`
  const weftMaskId = `logo-weft-${id}`
  const svgLabel = showWordmark
    ? { 'aria-hidden': true }
    : { role: 'img', 'aria-label': site.siteName }

  return (
    <span className={`group inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 40 40" fill="none" focusable="false" className="size-9 shrink-0" {...svgLabel}>
        <defs>
          {/* Cuts a gap in the left warp where the weft passes over it. */}
          <mask id={warpMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="40" height="40">
            <rect width="40" height="40" fill="white" />
            <path d={WEFT} fill="none" stroke="black" strokeWidth="8" strokeLinecap="round" />
          </mask>
          {/* Cuts a gap in the weft where it passes under the right warp. */}
          <mask id={weftMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="40" height="40">
            <rect width="40" height="40" fill="white" />
            <path d={WARP_RIGHT} fill="black" stroke="black" strokeWidth="3" strokeLinejoin="round" />
          </mask>
        </defs>
        <path d={WARP_LEFT} fill="currentColor" mask={`url(#${warpMaskId})`} />
        <path
          d={WEFT}
          fill="none"
          strokeWidth="4.5"
          strokeLinecap="round"
          pathLength="1"
          strokeDasharray="1 1.1"
          strokeDashoffset="0"
          mask={`url(#${weftMaskId})`}
          className={`stroke-accent ${redraw ? WEFT_REDRAW : WEFT_HOVER}`}
        />
        <path d={WARP_RIGHT} fill="currentColor" />
      </svg>
      {showWordmark && (
        <span className="type-display text-[1.6rem] leading-none font-semibold">
          {site.wordmark.lead}
          <em className="text-accent-ink">{site.wordmark.emphasis}</em>
        </span>
      )}
    </span>
  )
}
