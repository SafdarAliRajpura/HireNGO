import { useState } from 'react'
import { iconMap } from '../../data/iconMap.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import StitchBorder from '../thread/StitchBorder.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'

// A frayed lower edge: loose threads of uneven length hanging from a thin band, tiled along
// the bottom 12px as a mask. The rest of the swatch is shown by a solid gradient layer.
const FRINGE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='26' height='12'%3E%3Cpath d='M0 0h26v3H0z M1 0h1.6v12H1z M4 0h1.6v7H4z M7 0h1.6v10H7z M10 0h1.6v5h-1.6z M13 0h1.6v12h-1.6z M16 0h1.6v8h-1.6z M19 0h1.6v11h-1.6z M22 0h1.6v6h-1.6z M24.4 0h1.6v9h-1.6z'/%3E%3C/svg%3E\")"
const FRAYED = {
  maskImage: `linear-gradient(#000, #000), ${FRINGE}`,
  maskSize: '100% calc(100% - 11px), 26px 12px',
  maskPosition: 'top, bottom',
  maskRepeat: 'no-repeat, repeat-x',
  WebkitMaskImage: `linear-gradient(#000, #000), ${FRINGE}`,
  WebkitMaskSize: '100% calc(100% - 11px), 26px 12px',
  WebkitMaskPosition: 'top, bottom',
  WebkitMaskRepeat: 'no-repeat, repeat-x',
}

const FACE = 'absolute inset-0 overflow-hidden rounded-3xl border border-border backface-hidden'
const FRONT_TINT =
  'bg-[color-mix(in_oklab,var(--dye)_11%,var(--surface))] dark:bg-[color-mix(in_oklab,var(--dye)_18%,var(--surface))]'
const BACK_TINT =
  'bg-[color-mix(in_oklab,var(--dye)_5%,var(--surface))] dark:bg-[color-mix(in_oklab,var(--dye)_9%,var(--surface))]'
const DYE_TEXT = 'text-[color:var(--dye)] dark:text-[color:color-mix(in_oklab,var(--dye)_60%,white)]'
// Dye deepened toward indigo by day (lightened by night) so small text keeps its contrast.
const DYE_INK = 'text-[color:color-mix(in_oklab,var(--dye)_50%,#1b1f4b)] dark:text-[color:color-mix(in_oklab,var(--dye)_55%,white)]'
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * A core value as a fabric swatch. The front shows the icon and title on a weave in the value's
 * dye; it turns over (CSS 3D) on hover and keyboard focus, or with a click, tap or Enter
 * (aria-pressed), to show the description on a lighter weave. Screen readers get the title and
 * then the description from the front; the back is hidden from them. Reduced motion: no flip,
 * the description sits under the title.
 */
export default function ValueSwatch({ value }) {
  const reducedMotion = usePrefersReducedMotion()
  const [turned, setTurned] = useState(false)
  const Icon = iconMap[value.icon]

  const icon = (
    <span className="grid size-12 place-items-center rounded-2xl bg-surface/80 shadow-soft">
      {Icon && <Icon className={`size-6 ${DYE_TEXT}`} strokeWidth={1.75} />}
    </span>
  )

  if (reducedMotion) {
    return (
      <div
        className={`relative flex min-h-64 flex-col gap-8 overflow-hidden rounded-3xl border border-border p-6 pb-9 sm:p-7 sm:pb-10 ${FRONT_TINT}`}
        style={{ '--dye': value.dye, ...FRAYED }}
      >
        <WovenPattern color="var(--dye)" density={1.1} opacity={0.14} />
        <div className="relative">{icon}</div>
        <div className="relative mt-auto">
          <h3 className="text-3xl leading-tight sm:text-4xl">{value.title}</h3>
          <p className="mt-3 text-fg">{value.description}</p>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      aria-pressed={turned}
      onClick={() => setTurned((current) => !current)}
      className={`group block aspect-[6/5] w-full cursor-pointer rounded-3xl text-left perspective-[1000px] ${FOCUS_RING}`}
      style={{ '--dye': value.dye }}
    >
      <span
        className={`relative block size-full transition-transform duration-700 ease-thread transform-3d group-hover:rotate-y-180 group-focus-visible:rotate-y-180 ${turned ? 'rotate-y-180' : ''}`}
      >
        {/* Front: read by screen readers, title first, then the description. */}
        <span className={`${FACE} ${FRONT_TINT} flex flex-col justify-between p-6 pb-9 sm:p-7 sm:pb-10`} style={FRAYED}>
          <WovenPattern color="var(--dye)" density={1.1} opacity={0.26} />
          <span className="relative">{icon}</span>
          <span className="relative">
            <span className="type-display block text-3xl leading-tight font-medium sm:text-4xl">{value.title}</span>
            <span className="sr-only">. {value.description}</span>
          </span>
        </span>

        {/* Back: the same words, visual only. */}
        <span
          aria-hidden="true"
          className={`${FACE} ${BACK_TINT} flex rotate-y-180 flex-col justify-center p-7 pb-10 sm:p-8 sm:pb-11`}
          style={FRAYED}
        >
          <WovenPattern color="var(--dye)" density={2} opacity={0.1} />
          <StitchBorder inset={10} radius={24} run={false} className={`${DYE_TEXT} opacity-60`} />
          <span className={`relative text-xs font-semibold tracking-[0.2em] uppercase ${DYE_INK}`}>
            {value.title}
          </span>
          <span className="relative mt-3 text-lg leading-relaxed text-fg">{value.description}</span>
        </span>
      </span>
    </button>
  )
}
