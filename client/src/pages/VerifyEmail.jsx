import { LogIn } from 'lucide-react'
import { Navigate, useSearchParams } from 'react-router'
import AccountPage from '../components/account/AccountPage.jsx'
import ConfirmLinkProblem from '../components/account/ConfirmLinkProblem.jsx'
import PageLoader from '../components/layout/PageLoader.jsx'
import ButtonLink from '../components/ui/ButtonLink.jsx'
import { verifyEmail } from '../data/account.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { afterConfirmPath } from '../lib/account.js'
import { LOGIN_PATH, loginPath, safeNextPath } from '../lib/nextPath.js'
import useSession from '../session/useSession.js'

/**
 * /verify-email: where a confirmation link lands, after the server has checked it.
 * - ?error=TOKEN_EXPIRED, or another error: the link did not work; offer a fresh one.
 * - Otherwise the email is confirmed and the server has signed the person in, so they go on to
 *   ?next= when the link carries one (a team invite, say), otherwise to their onboarding or area.
 *   Without a session (a link opened a second time, say) they are asked to log in.
 */
export default function VerifyEmail() {
  usePageMeta(verifyEmail.meta)
  const [params] = useSearchParams()
  const error = params.get('error')
  const next = safeNextPath(params.get('next'))
  const session = useSession()

  if (error) return <ConfirmLinkProblem expired={error === 'TOKEN_EXPIRED'} />
  if (session.status === 'loading') return <PageLoader />
  if (session.status === 'signedIn') {
    return <Navigate to={next ?? afterConfirmPath(session.user.accountType)} replace />
  }

  const copy = session.status === 'signedOut' ? verifyEmail.confirmed : verifyEmail.problem
  return (
    <AccountPage eyebrow={copy.eyebrow} heading={copy.heading} intro={copy.intro}>
      <ButtonLink to={next ? loginPath({ pathname: next }) : LOGIN_PATH} className="w-full">
        <LogIn aria-hidden="true" className="size-4 shrink-0" />
        {copy.login}
      </ButtonLink>
    </AccountPage>
  )
}
