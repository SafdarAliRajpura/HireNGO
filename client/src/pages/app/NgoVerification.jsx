import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import PageLoader from '../../components/layout/PageLoader.jsx'
import VerificationEditor from '../../components/orgVerification/VerificationEditor.jsx'
import { orgVerification } from '../../data/orgVerification.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { NGO_ONBOARDING_PATH } from '../../lib/account.js'
import { MY_ORGANIZATION_API } from '../../lib/ngoOrganization.js'

/**
 * The verification page at /org/verification (docs/MVP_SPEC.md, B3). It loads the account's
 * organization; before onboarding has made one it links there, and a failed load offers a
 * retry. A lapsed session is refreshed, and the page then sends them to log in.
 */
export default function NgoVerification({ item }) {
  usePageMeta({ title: item.label })
  const { status, data, retry } = useAccountApi(MY_ORGANIZATION_API)

  if (status === 'loading') return <PageLoader />
  if (status === 'error') {
    const copy = orgVerification.loadFailed
    return <JobsMessage as="h1" role="alert" heading={copy.heading} body={copy.body} action={{ label: copy.action, onClick: retry }} />
  }
  if (!data.organization) {
    const copy = orgVerification.none
    return <JobsMessage as="h1" heading={copy.heading} body={copy.body} action={{ label: copy.action, to: NGO_ONBOARDING_PATH }} />
  }
  return <VerificationEditor initialOrg={data.organization} role={data.role} />
}
