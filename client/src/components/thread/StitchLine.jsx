/**
 * A straight dashed "stitch" line (SVG, dashes 6 6) that spans the width of its box.
 * Set the colour with a text-* class and place it with className.
 */
export default function StitchLine({ className = '', strokeWidth = 1.5, dash = 6 }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none block h-0.5 w-full overflow-visible ${className}`}
    >
      <line
        x1="0"
        y1="1"
        x2="100%"
        y2="1"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeDasharray={`${dash} ${dash}`}
        strokeLinecap="round"
      />
    </svg>
  )
}
