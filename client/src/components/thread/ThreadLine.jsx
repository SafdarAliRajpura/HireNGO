// A slightly wavy line, like a loose thread laid flat.
const PATH = 'M1 3.5C12 1.5 22 5.5 34 3.5S56 1.5 67 3.5 88 5.5 99 3'

/**
 * A 2px marigold thread that draws in from the left when its `group` parent is hovered,
 * focused with the keyboard, or marks the current page (aria-current="page").
 * Size and place it with className; it stretches to any width without thickening.
 * Under reduced motion it appears without the draw.
 */
export default function ThreadLine({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 100 7"
      preserveAspectRatio="none"
      fill="none"
      className={`pointer-events-none text-accent [clip-path:inset(0_100%_0_0)] transition-[clip-path] duration-500 ease-thread group-hover:[clip-path:inset(0)] group-focus-visible:[clip-path:inset(0)] group-aria-[current=page]:[clip-path:inset(0)] motion-reduce:transition-none ${className}`}
    >
      <path
        d={PATH}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
