import { useId } from 'react'
import { categories } from '../../data/categories.js'

// Small static drawings of the four journey stations, on a 120 x 120 grid. Used by the
// static poster (before the 3D scene loads) and by the plain card list (reduced motion).

const EDUCATION_BLUE = categories.find((category) => category.id === 'education')?.dye ?? '#3b5bdb'
const PETAL_DYES = [null, ...categories.map((category) => category.dye)] // null = marigold

const RING = 'stroke-[#1b1f4b] dark:stroke-[#5c66d6]'
const MARIGOLD = 'stroke-accent'
const BLUE =
  'stroke-[color:var(--blue)] dark:stroke-[color:color-mix(in_oklab,var(--blue)_70%,white)]'
const DYE_STROKE = 'stroke-[color:var(--dye)] dark:stroke-[color:color-mix(in_oklab,var(--dye)_70%,white)]'
const DYE_FILL = 'fill-[color:var(--dye)] dark:fill-[color:color-mix(in_oklab,var(--dye)_70%,white)]'

const round = (value) => Math.round(value * 10) / 10

// Match: two strands twisting together, tightening to the right. Each piece is centred on a
// crossing; the strand in front at that crossing is drawn last.
const TWIST_TURNS = 2.5
const TWIST_CROSSINGS = TWIST_TURNS * 2
function strandPoint(t, phase) {
  const x = 8 + 104 * t
  const centre = 74 - 28 * t
  const amplitude = 20 - 15 * t ** 1.2
  return [round(x), round(centre + amplitude * Math.sin(phase + TWIST_TURNS * Math.PI * 2 * t))]
}
function strandPath(from, to, phase) {
  const steps = 14
  const points = Array.from({ length: steps + 1 }, (_, i) =>
    strandPoint(from + ((to - from) * i) / steps, phase),
  )
  return `M${points.map(([x, y]) => `${x} ${y}`).join(' L')}`
}
const TWIST_PIECES = Array.from({ length: TWIST_CROSSINGS + 1 }, (_, k) => {
  const from = Math.max(0, (k - 0.5) / TWIST_CROSSINGS)
  const to = Math.min(1, (k + 0.5) / TWIST_CROSSINGS)
  return {
    k,
    marigold: strandPath(from, to, 0),
    blue: strandPath(from, to, Math.PI),
    marigoldInFront: k % 2 === 0,
  }
})

// Join: a small square of plain weave. Each marigold row goes over one warp and under the next.
const WARPS = Array.from({ length: 6 }, (_, w) => 30 + w * 12)
const ROWS = Array.from({ length: 5 }, (_, r) => 31.2 + r * 14.4)
const CROSSINGS = ROWS.flatMap((y, r) => WARPS.map((x, w) => ({ x, y, over: (w + r) % 2 === 0 })))

// Impact: threads radiating from a knot, each ending in a small knot of its own.
const PETALS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + 0.2
  const length = i % 2 === 0 ? 46 : 32
  const bend = 0.35
  const tip = [60 + Math.cos(angle) * length, 60 + Math.sin(angle) * length]
  const control = [
    60 + Math.cos(angle - bend) * length * 0.55,
    60 + Math.sin(angle - bend) * length * 0.55,
  ]
  return {
    d: `M60 60 Q${round(control[0])} ${round(control[1])} ${round(tip[0])} ${round(tip[1])}`,
    tip: tip.map(round),
    dye: PETAL_DYES[i % PETAL_DYES.length],
  }
})

function searchGlyph() {
  return (
    <>
      <ellipse cx="60" cy="60" rx="31" ry="45" className="fill-accent/10" />
      {/* Behind the ring on the far side, in front of it on the near side. */}
      <path d="M60 60C78 54 96 45 114 38" fill="none" strokeWidth="4" strokeLinecap="round" className={MARIGOLD} />
      <ellipse cx="60" cy="60" rx="22" ry="36" fill="none" strokeWidth="7" className={RING} />
      <path d="M6 84C24 78 42 66 60 60" fill="none" strokeWidth="4" strokeLinecap="round" className={MARIGOLD} />
    </>
  )
}

function matchGlyph() {
  return (
    <g fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" style={{ '--blue': EDUCATION_BLUE }}>
      {TWIST_PIECES.map((piece) =>
        piece.marigoldInFront ? (
          <g key={piece.k}>
            <path d={piece.blue} className={BLUE} />
            <path d={piece.marigold} className={MARIGOLD} />
          </g>
        ) : (
          <g key={piece.k}>
            <path d={piece.marigold} className={MARIGOLD} />
            <path d={piece.blue} className={BLUE} />
          </g>
        ),
      )}
    </g>
  )
}

function joinGlyph(id) {
  const warpMask = `${id}-warp`
  const weftMask = `${id}-weft`
  return (
    <>
      <defs>
        {/* Gaps where a thread passes underneath, so the one on top reads clearly. */}
        <mask id={warpMask} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <rect width="120" height="120" fill="white" />
          {CROSSINGS.filter((c) => c.over).map((c) => (
            <rect key={`${c.x}-${c.y}`} x={c.x - 3} y={c.y - 4.5} width="6" height="9" fill="black" />
          ))}
        </mask>
        <mask id={weftMask} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <rect width="120" height="120" fill="white" />
          {CROSSINGS.filter((c) => !c.over).map((c) => (
            <rect key={`${c.x}-${c.y}`} x={c.x - 3.5} y={c.y - 4} width="7" height="8" fill="black" />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${warpMask})`} strokeWidth="3" strokeLinecap="round" className="stroke-fg-muted/50">
        {WARPS.map((x) => (
          <line key={x} x1={x} y1="18" x2={x} y2="102" />
        ))}
      </g>
      <g mask={`url(#${weftMask})`} strokeWidth="5" strokeLinecap="round" className={MARIGOLD}>
        {ROWS.map((y) => (
          <line key={y} x1="18" y1={y} x2="102" y2={y} />
        ))}
      </g>
    </>
  )
}

function impactGlyph() {
  return (
    <>
      <g fill="none" strokeWidth="2.5" strokeLinecap="round">
        {PETALS.map((petal) => (
          <path
            key={petal.d}
            d={petal.d}
            className={petal.dye ? DYE_STROKE : MARIGOLD}
            style={petal.dye ? { '--dye': petal.dye } : undefined}
          />
        ))}
      </g>
      {PETALS.map((petal) => (
        <circle
          key={`${petal.d}-knot`}
          cx={petal.tip[0]}
          cy={petal.tip[1]}
          r="3.4"
          className={petal.dye ? DYE_FILL : 'fill-accent'}
          style={petal.dye ? { '--dye': petal.dye } : undefined}
        />
      ))}
      <circle cx="60" cy="60" r="7" className="fill-accent" />
    </>
  )
}

/**
 * A static drawing of one journey station: 0 Search (the eye of a needle), 1 Match (two
 * threads twisting), 2 Join (a woven square) or 3 Impact (a bloom). Decorative.
 * Any other props (className, x, y, width, height) go on the <svg>.
 */
export default function StationGlyph({ index, ...props }) {
  const id = useId().replace(/:/g, '')
  const drawings = [searchGlyph, matchGlyph, () => joinGlyph(id), impactGlyph]
  const draw = drawings[index] ?? searchGlyph

  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" {...props}>
      {draw()}
    </svg>
  )
}
