import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import PageLoader from '../../components/layout/PageLoader.jsx'
import RolesManager from '../../components/orgRoles/RolesManager.jsx'
import { orgOpportunities } from '../../data/orgOpportunities.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { NGO_ONBOARDING_PATH } from '../../lib/account.js'
import { MY_ORGANIZATION_API } from '../../lib/ngoOrganization.js'

/**
 * The roles page at /org/opportunities (docs/MVP_SPEC.md, B6 and 2). It loads the account's
 * organization; before onboarding has made one it links there, and a failed load offers a
 * retry. A lapsed session is refreshed, and the page then sends them to log in.
 */
export default function NgoOpportunities({ area, item }) {
  usePageMeta({ title: item.label })
  const { status, data, retry } = useAccountApi(MY_ORGANIZATION_API)

  if (status === 'loading') return <PageLoader />
  if (status === 'error') {
    const copy = orgOpportunities.loadFailed
    return <JobsMessage as="h1" role="alert" heading={copy.heading} body={copy.body} action={{ label: copy.action, onClick: retry }} />
  }
  if (!data.organization) {
    const copy = orgOpportunities.none
    return <JobsMessage as="h1" heading={copy.heading} body={copy.body} action={{ label: copy.action, to: NGO_ONBOARDING_PATH }} />
  }
  return <RolesManager org={data.organization} area={area} item={item} />
}
