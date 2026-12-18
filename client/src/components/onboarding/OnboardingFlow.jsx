import { useEffect } from 'react'
import { onboarding } from '../../data/onboarding.js'
import useApi from '../../hooks/useApi.js'
import { PROFILE_API } from '../../lib/talentProfile.js'
import useSession from '../../session/useSession.js'
import JobsMessage from '../jobs/JobsMessage.jsx'
import PageLoader from '../layout/PageLoader.jsx'
import OnboardingSteps from './OnboardingSteps.jsx'

/**
 * Loads the signed-in person's profile, then shows the onboarding steps, so someone who comes
 * back sees what they saved before. A failed load offers a retry; a lapsed session is
 * refreshed, and the page then sends them to log in.
 */
export default function OnboardingFlow() {
  const { status, data, error, retry } = useApi(PROFILE_API)
  const { refresh } = useSession()

  useEffect(() => {
    if (error?.status === 401) refresh()
  }, [error, refresh])

  if (status === 'loading') return <PageLoader />
  if (status === 'error') {
    const copy = onboarding.loadFailed
    return (
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <JobsMessage as="h1" role="alert" heading={copy.heading} body={copy.body} action={{ label: copy.action, onClick: retry }} />
      </section>
    )
  }
  return <OnboardingSteps profile={data.profile} />
}
