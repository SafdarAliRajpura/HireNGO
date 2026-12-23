import { useParams } from 'react-router'
import RoleReview from '../../components/adminRoles/RoleReview.jsx'
import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import PageLoader from '../../components/layout/PageLoader.jsx'
import { adminRoles } from '../../data/adminRoles.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { ADMIN_ROLES_API } from '../../lib/adminRoles.js'
import { itemHref } from '../../lib/appAreas.js'

const copy = adminRoles.review

/**
 * The review of one role at /admin/opportunities/:id. It loads the role, what the checks found,
 * its organization and history; an unknown one gets a way back to the queue, and a failed load
 * offers a retry.
 */
export default function AdminOpportunity({ area, item }) {
  const { id } = useParams()
  const { status, data, error, retry } = useAccountApi(`${ADMIN_ROLES_API}/${encodeURIComponent(id)}`)
  const base = itemHref(area, item)
  const missing = status === 'error' && error.status === 404
  usePageMeta({ title: status === 'success' ? data.opportunity.title : missing ? copy.notFound.meta.title : item.label })

  if (status === 'loading') return <PageLoader />
  if (missing) {
    return <JobsMessage as="h1" heading={copy.notFound.heading} body={copy.notFound.body} action={{ label: copy.notFound.action, to: base }} />
  }
  if (status === 'error') {
    const failed = copy.loadFailed
    return <JobsMessage as="h1" role="alert" heading={failed.heading} body={failed.body} action={{ label: failed.action, onClick: retry }} />
  }
  return <RoleReview key={data.opportunity.id} initialReview={data} base={base} />
}
