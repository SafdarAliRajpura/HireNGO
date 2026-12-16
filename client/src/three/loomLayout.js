// Shape of the hero loom, shared by the three.js scene (loomScene.js) and its static SVG
// fallback (LoomFallback.jsx) so both draw the same cloth. No three.js imports here, so the
// fallback can use it without pulling three into the main bundle.

export const WARP_COUNT = 28
export const WARP_COUNT_NARROW = 14
/** Weft rows as a share of the view height, measured from the centre (positive is up). */
export const WEFT_ROWS = [-0.36, -0.18, 0.01, 0.19, 0.37]
export const KNOT_COUNT = 12

/**
 * Where the knots sit: { warp, weft } crossings spread across the width. Only even warps are
 * used, because those stay visible when narrow screens show every second warp.
 * offsets: numbers from 0 to 1, one per knot, that nudge each knot within its column.
 */
export function knotCrossings(offsets) {
  const evenWarps = WARP_COUNT / 2
  return offsets.map((offset, index) => ({
    warp: 2 * Math.min(evenWarps - 1, Math.floor(((index + offset * 0.9) * evenWarps) / KNOT_COUNT)),
    weft: index % WEFT_ROWS.length,
  }))
}
