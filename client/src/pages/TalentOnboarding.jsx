import { Navigate, useLocation } from 'react-router'
import OnboardingFlow from '../components/onboarding/OnboardingFlow.jsx'
import PageLoader from '../components/layout/PageLoader.jsx'
import { areaRoots } from '../data/areaRoots.js'
import { onboarding } from '../data/onboarding.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { homeFor } from '../lib/appAreas.js'
import { loginPath } from '../lib/nextPath.js'
import useSession from '../session/useSession.js'

/**
 * /onboarding/talent: four short steps that set up a new job seeker's or volunteer's profile
 * (docs/MVP_SPEC.md, A2). The email confirmation link lands here.
 * - Signed out: off to log in, with a link back here.
 * - An NGO or staff account: off to its own area.
 * - A suspended account, or one that could not be loaded: off to /app, which explains.
 */
export default function TalentOnboarding() {
  usePageMeta(onboarding.meta)
  const session = useSession()
  const location = useLocation()

  if (session.status === 'loading') return <PageLoader />
  if (session.status === 'signedOut') return <Navigate to={loginPath(location)} replace />
  if (session.status !== 'signedIn') return <Navigate to={areaRoots.talent} replace />
  if (session.user.accountType !== 'talent') return <Navigate to={homeFor(session.user.accountType)} replace />

  return <OnboardingFlow />
}
