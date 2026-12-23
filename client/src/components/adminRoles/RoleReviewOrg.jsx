import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { adminRoles } from '../../data/adminRoles.js'
import { areaRoots } from '../../data/areaRoots.js'
import DetailRow from '../adminVerifications/DetailRow.jsx'
import StatusPill from '../adminVerifications/StatusPill.jsx'

const copy = adminRoles.review.organization
const LINK =
  'inline-flex min-h-11 items-center gap-1.5 rounded-sm font-semibold text-accent-ink hover:text-fg focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * The NGO behind the role, as staff see it: where its verification stands (with a link to that
 * review), where it is based, its private contact details and who wrote the role.
 */
export default function RoleReviewOrg({ organization, author }) {
  return (
    <>
      <dl className="grid gap-6 @md:grid-cols-2">
        <DetailRow label={copy.verification}>
          <StatusPill status={organization.verification} />
        </DetailRow>
        <DetailRow label={copy.place}>
          {organization.city}, {organization.state}
        </DetailRow>
        <DetailRow label={copy.email}>
          <span className="break-all">{organization.email}</span>
        </DetailRow>
        <DetailRow label={copy.phone}>{organization.phone}</DetailRow>
        {author && (
          <DetailRow label={copy.author} wide>
            {author.name} <span className="break-all text-fg-muted">({author.email})</span>
          </DetailRow>
        )}
      </dl>
      {organization.status !== 'active' && <p className="mt-4 text-sm font-semibold text-madder">{copy.suspended}</p>}
      <Link to={`${areaRoots.staff}/verifications/${organization.id}`} className={`${LINK} mt-4`}>
        {copy.openReview}
        <ArrowRight className="size-4" />
      </Link>
    </>
  )
}
