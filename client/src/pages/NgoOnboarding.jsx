import { Navigate, useLocation } from 'react-router'
import NgoOnboardingFlow from '../components/ngoOnboarding/NgoOnboardingFlow.jsx'
import PageLoader from '../components/layout/PageLoader.jsx'
import { areaRoots } from '../data/areaRoots.js'
import { ngoOnboarding } from '../data/ngoOnboarding.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { homeFor } from '../lib/appAreas.js'
import { loginPath } from '../lib/nextPath.js'
import useSession from '../session/useSession.js'

/**
 * /onboarding/ngo: three steps that set up a new NGO's organization and send it for
 * verification (docs/MVP_SPEC.md, B2 to B4). The email confirmation link of an NGO account
 * lands here.
 * - Signed out: off to log in, with a link back here.
 * - A talent or staff account: off to its own area.
 * - A suspended account, or one that could not be loaded: off to /org, which explains.
 */
export default function NgoOnboarding() {
  usePageMeta(ngoOnboarding.meta)
  const session = useSession()
  const location = useLocation()

  if (session.status === 'loading') return <PageLoader />
  if (session.status === 'signedOut') return <Navigate to={loginPath(location)} replace />
  if (session.status !== 'signedIn') return <Navigate to={areaRoots.ngo} replace />
  if (session.user.accountType !== 'ngo') return <Navigate to={homeFor(session.user.accountType)} replace />

  return <NgoOnboardingFlow />
}
