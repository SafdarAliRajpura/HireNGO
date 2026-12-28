import { BadgeCheck } from 'lucide-react'
import { useId } from 'react'
import { ngoHome } from '../../data/ngoHome.js'
import { orgProfile } from '../../data/orgProfile.js'
import CauseTag from '../jobs/CauseTag.jsx'
import SdgBadges from '../sdg/SdgBadges.jsx'
import OrgLogo from '../org/OrgLogo.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'
import ImpactFigures from './ImpactFigures.jsx'
import OrgOnlineLinks from './OrgOnlineLinks.jsx'

const copy = orgProfile.preview
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const PART = 'mt-6 border-t border-border pt-5'
const PART_LABEL = 'mb-3 text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase'

/**
 * The public profile as job seekers will see it, drawn from `org`: the saved profile with any
 * open section's draft laid over it (see previewOf), so it follows what is typed. Parts with
 * nothing in them stay out. The staff contact never shows. id lets the page link to it.
 */
export default function ProfilePreview({ org, id }) {
  const headingId = useId()
  const verified = org.verification?.status === 'verified'
  const place = [org.city, org.state].filter(Boolean).join(', ')
  const facts = [ngoHome.organization.legalTypes[org.legalType], place, org.foundedYear && copy.since(org.foundedYear)].filter(Boolean)
  const hasLinks = Boolean(org.website) || Object.values(org.social ?? {}).some(Boolean)

  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-24 rounded-3xl border border-border bg-surface p-4 shadow-soft sm:p-5">
      <div className="px-2 pt-2">
        <p className={EYEBROW}>{copy.label}</p>
        <h2 id={headingId} className="mt-2 text-xl leading-snug">
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-fg-muted">{copy.note}</p>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-bg">
        <div aria-hidden="true" className="relative h-20 bg-indigo">
          <WovenPattern color="var(--accent)" weftColor="#efe8d8" density={0.9} opacity={0.14} />
        </div>
        <div className="px-5 pb-6">
          <OrgLogo org={org} className="relative -mt-8 size-16 shadow-soft" />
          <p className="type-display mt-3 text-2xl leading-tight font-medium break-words text-fg">{org.name}</p>
          {verified && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-leaf">
              <BadgeCheck className="size-4 shrink-0" />
              {copy.verified}
            </p>
          )}
          <p className="mt-1.5 text-sm text-fg-muted">{facts.join(' · ')}</p>
          {org.mission && <p className="type-display mt-4 text-lg leading-snug text-fg italic">“{org.mission}”</p>}

          {org.impact?.length > 0 && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.impact}</p>
              <ImpactFigures figures={org.impact} />
            </div>
          )}

          {org.causes?.length > 0 && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.causes}</p>
              <ul className="flex flex-wrap gap-2">
                {org.causes.map((cause) => (
                  <li key={cause}>
                    <CauseTag category={cause} />
                  </li>
                ))}
              </ul>
              <SdgBadges ids={org.sdgs} className="mt-4" />
              {org.statesServed?.length > 0 && (
                <p className="mt-4 text-sm leading-relaxed text-fg">
                  <span className="font-semibold">{copy.worksIn}:</span> {org.statesServed.join(', ')}
                </p>
              )}
            </div>
          )}

          {org.description && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.about}</p>
              <p className="text-sm leading-relaxed break-words whitespace-pre-line text-fg">{org.description}</p>
            </div>
          )}

          {hasLinks && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.online}</p>
              <OrgOnlineLinks org={org} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
