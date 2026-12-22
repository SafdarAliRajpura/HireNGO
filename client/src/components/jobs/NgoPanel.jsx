import { ArrowRight, BadgeCheck, Building2, MapPin } from 'lucide-react'
import { pages } from '../../data/pages.js'
import { deepenForWhiteText } from '../../lib/color.js'
import { causeOf } from '../../lib/jobFormat.js'
import { ngoPath } from '../../lib/ngoDirectory.js'
import StitchBorder from '../thread/StitchBorder.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'
import CauseTag from './CauseTag.jsx'

const copy = pages.jobDetail.ngo
const verifiedLabel = pages.jobCard.verified

/** "Vidya Deep Collective" gives "VD": the first letters of the first two words. */
function initialsOf(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

/**
 * The NGO behind a role: a woven monogram in its main cause's dye, where it works and what it
 * does, and a link to its public profile when it has one (ngo.profile).
 */
export default function NgoPanel({ ngo, headingId }) {
  const dye = deepenForWhiteText(causeOf(ngo.causes?.[0]).dye)

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
    >
      <h2 id={headingId} className="font-sans text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
        {copy.heading}
      </h2>

      <div className="mt-5 flex items-center gap-4">
        <div aria-hidden="true" className="relative grid size-16 shrink-0 place-items-center">
          <StitchBorder radius="full" className="text-accent" />
          <span
            className="relative grid size-12 place-items-center overflow-hidden rounded-full text-white"
            style={{ backgroundColor: dye }}
          >
            <WovenPattern color="#ffffff" density={1.6} opacity={0.18} />
            <span className="type-display relative text-lg font-medium">{initialsOf(ngo.name)}</span>
          </span>
        </div>
        <div className="min-w-0">
          <p className="type-display text-xl leading-snug font-medium text-fg">{ngo.name}</p>
          {ngo.verified && (
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
              <BadgeCheck className="size-4" />
              {verifiedLabel}
            </p>
          )}
        </div>
      </div>

      <p className="mt-5 text-sm text-fg-muted">{ngo.description}</p>

      <dl className="mt-5 space-y-2 text-sm">
        <div className="flex items-start gap-2">
          <dt className="flex items-center gap-2 text-fg-muted">
            <MapPin className="size-4 shrink-0" />
            {copy.based}
          </dt>
          <dd className="font-semibold text-fg">
            {ngo.city}, {ngo.state}
          </dd>
        </div>
        {ngo.foundedYear && (
          <div className="flex items-start gap-2">
            <dt className="flex items-center gap-2 text-fg-muted">
              <Building2 className="size-4 shrink-0" />
              {copy.founded}
            </dt>
            <dd className="font-semibold text-fg">{ngo.foundedYear}</dd>
          </div>
        )}
        <div>
          <dt className="sr-only">{copy.causes}</dt>
          <dd className="flex flex-wrap gap-2 pt-2">
            {ngo.causes?.map((cause) => (
              <CauseTag key={cause} category={cause} />
            ))}
          </dd>
        </div>
      </dl>

      {ngo.profile && (
        <ThreadLink
          to={ngoPath(ngo.slug)}
          className="group mt-6 inline-flex items-center gap-2 rounded-full py-1 font-semibold text-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
        >
          {copy.profile}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
        </ThreadLink>
      )}
    </section>
  )
}
