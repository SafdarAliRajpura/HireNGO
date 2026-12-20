import { adminVerifications } from '../../data/adminVerifications.js'
import { ngoHome } from '../../data/ngoHome.js'
import { causeOf } from '../../lib/jobFormat.js'
import DetailRow from './DetailRow.jsx'

const copy = adminVerifications.review.fields
const LINK =
  'break-all text-accent-ink underline decoration-accent/60 underline-offset-4 hover:decoration-accent-ink focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

const missing = <span className="text-fg-muted">{copy.notGiven}</span>

/**
 * What the NGO told HireNGO about itself, for the moderator to compare with the documents:
 * its description, legal type, founding year, place, causes, website, the contact details
 * only staff see, and its owner's account.
 */
export default function ReviewDetails({ organization, owner }) {
  return (
    <dl className="grid gap-6 @md:grid-cols-2">
      <DetailRow label={copy.description} wide>
        <span className="whitespace-pre-line">{organization.description}</span>
      </DetailRow>
      <DetailRow label={copy.legalType}>{ngoHome.organization.legalTypes[organization.legalType] ?? organization.legalType}</DetailRow>
      <DetailRow label={copy.founded}>{organization.foundedYear ?? missing}</DetailRow>
      <DetailRow label={copy.place}>
        {organization.city}, {organization.state}
      </DetailRow>
      <DetailRow label={copy.causes}>{organization.causes.map((id) => causeOf(id).label).join(', ')}</DetailRow>
      <DetailRow label={copy.website}>
        {organization.website ? (
          <a href={organization.website} target="_blank" rel="noopener noreferrer" className={LINK}>
            {organization.website}
            <span className="sr-only"> {copy.newTab}</span>
          </a>
        ) : (
          missing
        )}
      </DetailRow>
      <DetailRow label={copy.email}>
        <a href={`mailto:${organization.email}`} className={LINK}>
          {organization.email}
        </a>
      </DetailRow>
      <DetailRow label={copy.phone}>
        <a href={`tel:${organization.phone.replace(/[^\d+]/g, '')}`} className={LINK}>
          {organization.phone}
        </a>
      </DetailRow>
      <DetailRow label={copy.owner}>
        {owner ? (
          <>
            {owner.name}
            <span className="block text-sm break-all text-fg-muted">{owner.email}</span>
          </>
        ) : (
          missing
        )}
      </DetailRow>
    </dl>
  )
}
