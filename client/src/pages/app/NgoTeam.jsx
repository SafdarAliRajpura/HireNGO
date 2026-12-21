import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import PageLoader from '../../components/layout/PageLoader.jsx'
import TeamEditor from '../../components/team/TeamEditor.jsx'
import { team } from '../../data/team.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { NGO_ONBOARDING_PATH } from '../../lib/account.js'
import { MY_ORGANIZATION_API } from '../../lib/ngoOrganization.js'

/**
 * The team page at /org/team (docs/MVP_SPEC.md, B5). It loads the account's organization;
 * before onboarding has made one it links there, and a failed load offers a retry. A lapsed
 * session is refreshed, and the page then sends them to log in.
 */
export default function NgoTeam({ item }) {
  usePageMeta({ title: item.label })
  const { status, data, retry } = useAccountApi(MY_ORGANIZATION_API)

  if (status === 'loading') return <PageLoader />
  if (status === 'error') {
    const copy = team.loadFailed
    return <JobsMessage as="h1" role="alert" heading={copy.heading} body={copy.body} action={{ label: copy.action, onClick: retry }} />
  }
  if (!data.organization) {
    const copy = team.none
    return <JobsMessage as="h1" heading={copy.heading} body={copy.body} action={{ label: copy.action, to: NGO_ONBOARDING_PATH }} />
  }
  return <TeamEditor org={data.organization} role={data.role} />
}
