import { BadgeCheck, BriefcaseBusiness, MapPin } from 'lucide-react'
import { ngoDirectory } from '../../data/ngos.js'
import { causeOf } from '../../lib/jobFormat.js'
import { ngoPath } from '../../lib/ngoDirectory.js'
import CauseTag from '../jobs/CauseTag.jsx'
import OrgLogo from '../org/OrgLogo.jsx'
import SdgBadges from '../sdg/SdgBadges.jsx'
import StitchBorder from '../thread/StitchBorder.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'

const copy = ngoDirectory.card

/**
 * One NGO in the directory. The whole card links to its profile (the name's link stretches over
 * it). As on the job cards, a thread in its main cause's dye runs along the top and pulls taut on
 * hover, while the card lifts 4px and a marigold stitch appears. `from` is the directory's query
 * string, so the profile's back link returns to the same results.
 */
export default function NgoCard({ ngo, from = '' }) {
  const cause = causeOf(ngo.causes[0])

  return (
    <article className="group relative flex h-full flex-col rounded-3xl border border-border bg-surface p-6 shadow-soft transition-[translate,box-shadow] duration-300 ease-thread hover:-translate-y-1 hover:shadow-lift has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent-ink has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-bg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <span
        aria-hidden="true"
        className="absolute inset-x-6 top-0 h-[3px] origin-left scale-x-[0.3] rounded-b-full transition-[scale] duration-500 ease-thread group-hover:scale-x-100 motion-reduce:transition-none"
        style={{ backgroundColor: cause.dye }}
      />
      <StitchBorder
        inset={6}
        radius={24}
        className="text-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
      />

      <div className="flex items-start gap-4">
        <OrgLogo org={ngo} className="size-14" />
        <div className="min-w-0">
          <h3 className="text-xl leading-snug text-balance break-words">
            <ThreadLink
              to={ngoPath(ngo.slug)}
              state={{ from }}
              className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none"
            >
              {ngo.name}
            </ThreadLink>
          </h3>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
            <BadgeCheck className="size-4 shrink-0" />
            {copy.verified}
          </p>
        </div>
      </div>

      <p className="mt-4 line-clamp-3 text-sm text-fg-muted">{ngo.mission || ngo.description}</p>

      <ul className="mt-4 flex flex-wrap gap-2">
        {ngo.causes.map((id) => (
          <li key={id}>
            <CauseTag category={id} />
          </li>
        ))}
      </ul>
      <SdgBadges ids={ngo.sdgs} className="mt-3" />

      <div className="mt-auto pt-5">
        <ul className="space-y-2 border-t border-dashed border-border pt-4 text-sm text-fg">
          <li className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 size-4 shrink-0 text-fg-muted" />
            {ngo.city}, {ngo.state}
          </li>
          <li className={`flex items-start gap-2.5 ${ngo.openRoles > 0 ? 'font-semibold' : 'text-fg-muted'}`}>
            <BriefcaseBusiness className="mt-0.5 size-4 shrink-0 text-fg-muted" />
            {copy.roles(ngo.openRoles)}
          </li>
        </ul>
      </div>
    </article>
  )
}
