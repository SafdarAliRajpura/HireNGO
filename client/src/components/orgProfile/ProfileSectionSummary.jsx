import { LockKeyhole } from 'lucide-react'
import { ngoHome } from '../../data/ngoHome.js'
import { ngoOnboarding } from '../../data/ngoOnboarding.js'
import { orgProfile } from '../../data/orgProfile.js'
import { SOCIAL_NETWORK_IDS, displayUrl } from '../../lib/orgProfile.js'
import CauseTag from '../jobs/CauseTag.jsx'
import OrgLogo from '../org/OrgLogo.jsx'
import SdgTag from '../sdg/SdgTag.jsx'
import ImpactFigures from './ImpactFigures.jsx'
import SummaryList from './SummaryList.jsx'

const onboarding = ngoOnboarding.steps[0]
const labels = orgProfile.summary

/** What one profile section holds now, as saved: shown while it is not being edited. */
export default function ProfileSectionSummary({ sectionId, org }) {
  const copy = orgProfile.sections[sectionId]

  switch (sectionId) {
    case 'basics':
      return (
        <SummaryList
          items={[
            { label: onboarding.name.label, value: org.name },
            { label: onboarding.legalType.legend, value: ngoHome.organization.legalTypes[org.legalType] },
            { label: labels.basedIn, value: `${org.city}, ${org.state}` },
            { label: onboarding.foundedYear.label, value: org.foundedYear ? String(org.foundedYear) : '' },
          ]}
        />
      )

    case 'logo':
      return (
        <div className="flex items-center gap-4">
          <OrgLogo org={org} className="size-20" />
          <p className="min-w-0 text-sm break-words text-fg-muted">{org.logo ? org.logo.name : copy.none}</p>
        </div>
      )

    case 'story':
      return (
        <SummaryList
          items={[
            {
              label: copy.mission.label,
              value: org.mission && <span className="type-display text-lg leading-snug italic">“{org.mission}”</span>,
              wide: true,
            },
            {
              label: copy.description.label,
              value: <span className="block leading-relaxed whitespace-pre-line">{org.description}</span>,
              wide: true,
            },
          ]}
        />
      )

    case 'reach':
      return (
        <SummaryList
          items={[
            {
              label: labels.causes,
              value: (
                <ul className="flex flex-wrap gap-2">
                  {org.causes.map((cause) => (
                    <li key={cause}>
                      <CauseTag category={cause} />
                    </li>
                  ))}
                </ul>
              ),
              wide: true,
            },
            {
              label: labels.sdgs,
              value: org.sdgs?.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {org.sdgs.map((id) => (
                    <li key={id}>
                      <SdgTag id={id} />
                    </li>
                  ))}
                </ul>
              ),
              wide: true,
            },
            { label: labels.worksIn, value: org.statesServed.join(', ') || copy.statesServed.none, wide: true },
          ]}
        />
      )

    case 'impact':
      return org.impact.length > 0 ? (
        <ImpactFigures figures={org.impact} />
      ) : (
        <p className="text-fg-muted italic">{copy.empty}</p>
      )

    case 'links': {
      const networks = SOCIAL_NETWORK_IDS.filter((network) => org.social[network])
      return (
        <SummaryList
          items={[
            { label: onboarding.website.label, value: org.website && displayUrl(org.website), wide: true },
            ...(networks.length > 0
              ? networks.map((network) => ({ label: copy.social[network].label, value: displayUrl(org.social[network]) }))
              : [{ label: labels.socialPages, value: '' }]),
          ]}
        />
      )
    }

    case 'contact':
      return (
        <>
          <SummaryList
            items={[
              { label: onboarding.email.label, value: org.email },
              { label: onboarding.phone.label, value: org.phone },
            ]}
          />
          <p className="mt-4 flex items-start gap-2 text-sm text-fg-muted">
            <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-ink" />
            {onboarding.contactNote}
          </p>
        </>
      )

    default:
      return null
  }
}
