import { useParams } from 'react-router'
import VerificationReview from '../../components/adminVerifications/VerificationReview.jsx'
import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import PageLoader from '../../components/layout/PageLoader.jsx'
import { adminVerifications } from '../../data/adminVerifications.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { ADMIN_VERIFICATIONS_API } from '../../lib/adminVerifications.js'
import { itemHref } from '../../lib/appAreas.js'

const copy = adminVerifications.review

/**
 * The review of one NGO at /admin/verifications/:id. It loads the organization's details,
 * documents, checks and earlier decisions; an unknown one gets a way back to the queue, and a
 * failed load offers a retry.
 */
export default function AdminVerification({ area, item }) {
  const { id } = useParams()
  const { status, data, error, retry } = useAccountApi(`${ADMIN_VERIFICATIONS_API}/${encodeURIComponent(id)}`)
  const base = itemHref(area, item)
  const missing = status === 'error' && error.status === 404
  usePageMeta({ title: status === 'success' ? data.organization.name : missing ? copy.notFound.meta.title : item.label })

  if (status === 'loading') return <PageLoader />
  if (missing) {
    return <JobsMessage as="h1" heading={copy.notFound.heading} body={copy.notFound.body} action={{ label: copy.notFound.action, to: base }} />
  }
  if (status === 'error') {
    const failed = copy.loadFailed
    return <JobsMessage as="h1" role="alert" heading={failed.heading} body={failed.body} action={{ label: failed.action, onClick: retry }} />
  }
  return <VerificationReview key={data.organization.id} initialReview={data} base={base} />
}
