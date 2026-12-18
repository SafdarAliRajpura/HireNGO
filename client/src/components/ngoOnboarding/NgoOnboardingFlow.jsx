import { Navigate } from 'react-router'
import { areaRoots } from '../../data/areaRoots.js'
import { ngoOnboarding } from '../../data/ngoOnboarding.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import { MY_ORGANIZATION_API, ORG_ADMIN_ROLES } from '../../lib/ngoOrganization.js'
import JobsMessage from '../jobs/JobsMessage.jsx'
import PageLoader from '../layout/PageLoader.jsx'
import NgoOnboardingSteps from './NgoOnboardingSteps.jsx'

/**
 * Loads the NGO account's organization (none yet, on a first visit), then shows the steps, so
 * someone who comes back sees what they saved before. A failed load offers a retry; a lapsed
 * session is refreshed, and the page then sends them to log in. A member who may not change
 * the organization goes to its home instead.
 */
export default function NgoOnboardingFlow() {
  const { status, data, retry } = useAccountApi(MY_ORGANIZATION_API)

  if (status === 'loading') return <PageLoader />
  if (status === 'error') {
    const copy = ngoOnboarding.loadFailed
    return (
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <JobsMessage as="h1" role="alert" heading={copy.heading} body={copy.body} action={{ label: copy.action, onClick: retry }} />
      </section>
    )
  }
  if (data.organization && !ORG_ADMIN_ROLES.includes(data.role)) return <Navigate to={areaRoots.ngo} replace />
  return <NgoOnboardingSteps organization={data.organization} />
}
