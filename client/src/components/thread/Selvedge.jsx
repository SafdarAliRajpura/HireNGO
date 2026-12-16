import WovenPattern from './WovenPattern.jsx'

// One 12 x 24 tooth of a pinking-shear cut: straight along the top, a zigzag point at the bottom.
// Tiled across the strip as a mask, it gives the woven band its pinked lower edge.
const PINKED_EDGE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='24'%3E%3Cpath d='M0 0H12V17L6 24L0 17Z'/%3E%3C/svg%3E\")"

const MASK = {
  maskImage: PINKED_EDGE,
  maskRepeat: 'repeat-x',
  maskSize: '12px 24px',
  WebkitMaskImage: PINKED_EDGE,
  WebkitMaskRepeat: 'repeat-x',
  WebkitMaskSize: '12px 24px',
}

/**
 * A selvedge: the finished edge of handloom cloth. A 24px band of tight marigold and khadi
 * weave whose lower edge is pinked into a zigzag. Decorative.
 */
export default function Selvedge({ className = '' }) {
  return (
    <div aria-hidden="true" className={`relative h-6 bg-bg ${className}`} style={MASK}>
      <WovenPattern color="var(--fg)" weftColor="var(--accent)" density={2} opacity={0.9} />
    </div>
  )
}
