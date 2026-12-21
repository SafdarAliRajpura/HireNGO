import { LogIn, LogOut, UserPlus, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router'
import AccountPage from '../components/account/AccountPage.jsx'
import Button from '../components/forms/Button.jsx'
import ErrorSummary from '../components/forms/ErrorSummary.jsx'
import PageLoader from '../components/layout/PageLoader.jsx'
import InviteDetails from '../components/team/InviteDetails.jsx'
import ButtonLink from '../components/ui/ButtonLink.jsx'
import { invitePage } from '../data/team.js'
import useApi from '../hooks/useApi.js'
import usePageMeta from '../hooks/usePageMeta.js'
import {
  ORG_HOME_PATH,
  acceptInvite,
  inviteApi,
  inviteStep,
  loginFromInvite,
  signupFromInvite,
  teamFailure,
  welcomeFromInvite,
} from '../lib/team.js'
import useSession from '../session/useSession.js'
import useSignOut from '../session/useSignOut.js'

const copy = invitePage.pending
const NOTE = 'text-fg-muted'

/**
 * /invite/:token: where the link in a team invite email lands (docs/MVP_SPEC.md, B5 and N-09).
 * It shows the organization, the role and the address the invite went to, then what to do next:
 * - signed out: create an NGO account with that address, or log in (both come back here);
 * - signed in with another address: log out to use the right one;
 * - a Google account still to choose its type: choose NGO, then come back;
 * - an account that is not an NGO account: why it cannot join;
 * - the invited NGO account: "Join the team".
 * An invite that was used, revoked or has expired says so, and nothing changes.
 */
export default function Invite() {
  usePageMeta(invitePage.meta)
  const { token } = useParams()
  const session = useSession()
  const loaded = useApi(inviteApi(token))
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const [joining, setJoining] = useState(false)
  const [joined, setJoined] = useState(null)
  const [failure, setFailure] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const signOut = useSignOut(() => headingRef.current?.focus())

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  useEffect(() => {
    if (joined) headingRef.current?.focus()
  }, [joined])

  if (joined) {
    return (
      <AccountPage
        eyebrow={invitePage.eyebrow}
        heading={invitePage.joined.heading(joined.organization.name)}
        intro={invitePage.joined.intro(joined.role)}
        headingRef={headingRef}
        after={
          <ButtonLink to={ORG_HOME_PATH}>
            <Users aria-hidden="true" className="size-4 shrink-0" />
            {invitePage.joined.action}
          </ButtonLink>
        }
      />
    )
  }

  if (loaded.status === 'loading' || session.status === 'loading') return <PageLoader />
  if (loaded.status === 'error') {
    if (loaded.error.status === 404) {
      return <AccountPage eyebrow={invitePage.eyebrow} heading={invitePage.notFound.heading} intro={invitePage.notFound.intro} />
    }
    return (
      <AccountPage
        eyebrow={invitePage.eyebrow}
        heading={invitePage.loadFailed.heading}
        intro={invitePage.loadFailed.intro}
        after={
          <Button variant="secondary" onClick={loaded.retry}>
            {invitePage.loadFailed.action}
          </Button>
        }
      />
    )
  }

  const { invite } = loaded.data
  const step = inviteStep(invite, session)
  const orgName = invite.organization.name

  if (step === 'expired') {
    return (
      <AccountPage
        eyebrow={invitePage.eyebrow}
        heading={invitePage.expired.heading}
        intro={invitePage.expired.intro(orgName, invite.invitedBy)}
      />
    )
  }
  if (step === 'accepted') {
    const member = session.status === 'signedIn' && session.user.accountType === 'ngo'
    return (
      <AccountPage
        eyebrow={invitePage.eyebrow}
        heading={invitePage.used.heading}
        intro={invitePage.used.intro}
        after={
          member ? (
            <ButtonLink to={ORG_HOME_PATH}>{invitePage.used.open}</ButtonLink>
          ) : (
            <ButtonLink to={loginFromInvite(token)}>{invitePage.used.login}</ButtonLink>
          )
        }
      />
    )
  }

  async function join() {
    if (joining) return
    setJoining(true)
    setFailure(null)
    try {
      setJoined(await acceptInvite(token))
    } catch (error) {
      if (error.status === 401) {
        session.refresh()
      } else {
        setFailure(teamFailure(error).message)
        setAttempts((count) => count + 1)
      }
    } finally {
      setJoining(false)
    }
  }

  return (
    <AccountPage
      eyebrow={invitePage.eyebrow}
      heading={copy.heading(orgName)}
      intro={copy.intro(invite.invitedBy, invite.role)}
      headingRef={headingRef}
    >
      <ErrorSummary
        ref={summaryRef}
        errors={failure ? [{ message: failure }] : []}
        title={copy.failedTitle}
        className="mb-6"
      />
      <InviteDetails invite={invite} />

      <div className="mt-8 border-t border-dashed border-border pt-6">
        {step === 'signedOut' && (
          <>
            <p className={NOTE}>{copy.signedOut.body(invite.email)}</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <ButtonLink to={signupFromInvite(invite, token)} className="w-full sm:w-auto">
                <UserPlus aria-hidden="true" className="size-4 shrink-0" />
                {copy.signedOut.signup}
              </ButtonLink>
              <ButtonLink to={loginFromInvite(token)} variant="secondary" className="w-full sm:w-auto">
                <LogIn aria-hidden="true" className="size-4 shrink-0" />
                {copy.signedOut.login}
              </ButtonLink>
            </div>
          </>
        )}

        {step === 'wrongEmail' && (
          <>
            <p className={`${NOTE} break-words`}>{copy.wrongEmail.body(session.user.email, invite.email)}</p>
            <Button
              variant="secondary"
              icon={LogOut}
              loading={signOut.state === 'busy'}
              onClick={signOut.signOut}
              className="mt-5 w-full sm:w-auto"
            >
              {copy.wrongEmail.action}
            </Button>
            {signOut.state === 'failed' && (
              <p role="alert" className="mt-3 text-sm font-semibold text-madder">
                {copy.wrongEmail.failed}
              </p>
            )}
          </>
        )}

        {step === 'noType' && (
          <>
            <p className={NOTE}>{copy.noType.body}</p>
            <ButtonLink to={welcomeFromInvite(token)} className="mt-5 w-full sm:w-auto">
              {copy.noType.action}
            </ButtonLink>
          </>
        )}

        {step === 'wrongType' && <p className={`${NOTE} break-words`}>{copy.wrongType(invite.email)}</p>}

        {step === 'ready' && (
          <Button icon={Users} loading={joining} loadingLabel={copy.accepting} onClick={join} className="w-full">
            {copy.accept}
          </Button>
        )}
      </div>
    </AccountPage>
  )
}
