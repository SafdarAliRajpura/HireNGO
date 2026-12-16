import useCountUp from '../../hooks/useCountUp.js'
import WeavingCloth from '../home/WeavingCloth.jsx'
import StitchBorder from '../thread/StitchBorder.jsx'

/** "Volunteers placed" becomes "volunteers placed"; "NGOs joined" keeps its acronym. */
function toSentence(label) {
  const [first, ...rest] = label.split(' ')
  const isAcronym = /[A-Z].*[A-Z]/.test(first)
  return [isAcronym ? first : first.toLowerCase(), ...rest].join(' ')
}

/**
 * A tall impact card: an icon tile, a number that counts up once `start` is true, a label
 * and a short context line, over a cloth that weaves itself in step with the count.
 * Screen readers get the final text only (for example "12,500+ volunteers placed").
 */
export default function StatCounter({ value, label, suffix = '', context, icon: Icon, dye, start }) {
  const { value: current, progress } = useCountUp(value, { start })
  const finalText = `${value.toLocaleString('en-IN')}${suffix} ${toSentence(label)}`

  return (
    <div
      style={{ '--dye': dye }}
      className="group relative isolate flex h-full min-h-64 flex-col overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-soft transition-[translate,box-shadow] duration-300 ease-thread [--dye-ink:color-mix(in_oklab,var(--dye)_78%,var(--fg))] hover:-translate-y-1 hover:shadow-lift motion-reduce:transition-none lg:p-8 dark:[--dye-ink:color-mix(in_oklab,var(--dye)_60%,white)]"
    >
      <WeavingCloth progress={progress} dye={dye} />
      <StitchBorder
        radius={24}
        inset={6}
        className="text-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
      />

      <div className="relative flex flex-1 flex-col">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--dye)_16%,transparent)] text-[color:var(--dye-ink)]">
          <Icon className="size-6" />
        </span>

        <p className="mt-auto pt-10">
          <span
            aria-hidden="true"
            className="type-display block text-5xl leading-none font-medium tabular-nums md:text-[clamp(2.5rem,5.2vw,3.75rem)]"
          >
            {current.toLocaleString('en-IN')}
            {suffix}
          </span>
          <span className="sr-only">{finalText}</span>
        </p>
        <p aria-hidden="true" className="mt-3 font-semibold">
          {label}
        </p>
        <p className="mt-1 text-sm text-fg-muted">{context}</p>
      </div>
    </div>
  )
}
