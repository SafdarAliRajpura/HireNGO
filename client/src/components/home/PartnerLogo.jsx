import Knot from '../thread/Knot.jsx'
import ThreadLine from '../thread/ThreadLine.jsx'

/**
 * One logo in the partner ribbon, followed by a knot that sits in the middle of the
 * space after it. Spacing is padding on the item (never flex gap), so every copy of a
 * row has exactly the same width and the marquee loops without a jump.
 *
 * decorative: true for the repeated copies, which are hidden from assistive technology.
 *
 * Night theme: the grey logo is darkened and then inverted (Tailwind applies brightness
 * before invert), which turns mid-grey #808080 into a light grey that reads on the dark ribbon.
 */
export default function PartnerLogo({ partner, decorative = false }) {
  return (
    <li className="relative flex shrink-0 items-center pr-12 md:pr-16 motion-reduce:px-6 md:motion-reduce:px-8">
      <span className="group relative inline-flex">
        <img
          src={partner.logo}
          alt={decorative ? '' : partner.name}
          width={160}
          height={48}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-9 w-auto opacity-60 grayscale transition-[opacity,scale] duration-300 ease-thread select-none group-hover:scale-105 group-hover:opacity-100 motion-reduce:transition-none md:h-11 dark:brightness-[0.3] dark:invert"
        />
        <ThreadLine className="absolute -bottom-2 left-1/2 h-1.5 w-12 -translate-x-1/2" />
      </span>
      <span
        aria-hidden="true"
        className="absolute top-1/2 right-6 flex translate-x-1/2 -translate-y-1/2 md:right-8 motion-reduce:hidden"
      >
        <Knot size="sm" />
      </span>
    </li>
  )
}
