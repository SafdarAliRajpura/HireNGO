import { useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import AccountChoiceForm from '../components/account/AccountChoiceForm.jsx'
import AccountPage from '../components/account/AccountPage.jsx'
import PageLoader from '../components/layout/PageLoader.jsx'
import { welcome } from '../data/account.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { accountTypeFrom, afterConfirmPath } from '../lib/account.js'
import { firstName, homeFor } from '../lib/appAreas.js'
import { loginPath, safeNextPath } from '../lib/nextPath.js'
import useSession from '../session/useSession.js'

/**
 * /welcome: where Google sign-in returns. Someone who signed up with Google has no account type
 * yet, so this page asks for it, with the 18+ and Terms boxes, then opens their onboarding (or
 * `?next=`, such as a team invite, when that is a page on this site).
 * /welcome?as=ngo starts with the NGO card chosen. An account that already has a type goes on
 * at once: to `?next=` when that is a page on this site, otherwise to its home.
 * Signed out: off to log in, with a link back here.
 */
export default function Welcome() {
  usePageMeta(welcome.meta)
  const session = useSession()
  const location = useLocation()
  const [params] = useSearchParams()
  // Set once the type is stored here, so the page opens onboarding rather than the home.
  const [justChosen, setJustChosen] = useState(false)

  if (session.status === 'loading') return <PageLoader />
  if (session.status === 'signedOut') return <Navigate to={loginPath(location)} replace />
  if (session.status !== 'signedIn') return <Navigate to="/" replace />

  const { user } = session
  if (user.accountType) {
    const next = safeNextPath(params.get('next'))
    const to = next ?? (justChosen ? afterConfirmPath(user.accountType) : homeFor(user.accountType))
    return <Navigate to={to} replace />
  }

  return (
    <AccountPage eyebrow={welcome.eyebrow} heading={welcome.heading} intro={welcome.intro(firstName(user.name))} wide>
      <AccountChoiceForm
        initialType={accountTypeFrom(params.get('as'))}
        onChosen={async () => {
          setJustChosen(true)
          // Once the session has the type, the page moves on (see above).
          await session.refresh()
        }}
        onTaken={() => session.refresh()}
      />
    </AccountPage>
  )
}
