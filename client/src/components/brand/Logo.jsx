import { useId } from 'react'
import { site } from '../../data/site.js'

// The mark is an "H" woven from threads, drawn in a 40 x 40 box.
// Two warp threads (slightly tapered ends) are crossed by a marigold weft that
// passes over the left warp and under the right one, like a stitch.
const WARP_LEFT =
  'M10.6 4.5C11.3 3.8 12.7 3.8 13.4 4.5L14.5 10V30L13.4 35.5C12.7 36.2 11.3 36.2 10.6 35.5L9.5 30V10Z'
const WARP_RIGHT =
  'M26.6 4.5C27.3 3.8 28.7 3.8 29.4 4.5L30.5 10V30L29.4 35.5C28.7 36.2 27.3 36.2 26.6 35.5L25.5 30V10Z'
const WEFT = 'M4 21.5C9 17.5 15 17.5 20 20S31 22.5 36 18.5'

export default function Logo({ showWordmark = true, className = '' }) {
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
          className="stroke-accent motion-safe:group-hover:animate-weft-draw motion-safe:group-focus-visible:animate-weft-draw"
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
