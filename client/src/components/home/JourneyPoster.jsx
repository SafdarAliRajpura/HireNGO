import StationGlyph from './StationGlyph.jsx'

// Where each station sits on the poster's 1000 x 640 grid, along a gentle diagonal.
const STATIONS = [
  [190, 160],
  [420, 270],
  [640, 380],
  [850, 480],
]
const BADGE_RADIUS = 78
const GLYPH_SIZE = 124

// One marigold thread through all four stations, from off the left edge to off the right.
const THREAD =
  'M-30 96C70 120 120 160 190 160S330 262 420 270S560 372 640 380S780 470 850 480S950 540 1030 580'

/**
 * The static stand-in for the 3D journey: the four stations as badges on one thread.
 * Shown until the scene loads, and kept if WebGL fails. Decorative.
 */
export default function JourneyPoster({ className = '' }) {
  return (
    <svg
      viewBox="0 0 1000 640"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d={THREAD} fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-accent" />
      {STATIONS.map(([x, y], index) => (
        <g key={index}>
          <circle cx={x} cy={y} r={BADGE_RADIUS} className="fill-surface stroke-border" strokeWidth="1.5" />
          <circle
            cx={x}
            cy={y}
            r={BADGE_RADIUS - 8}
            fill="none"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            className="stroke-accent/60"
          />
          <StationGlyph
            index={index}
            x={x - GLYPH_SIZE / 2}
            y={y - GLYPH_SIZE / 2}
            width={GLYPH_SIZE}
            height={GLYPH_SIZE}
          />
        </g>
      ))}
    </svg>
  )
}
