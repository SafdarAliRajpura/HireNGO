import { useEffect, useRef, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import AccountPage from '../components/account/AccountPage.jsx'
import CheckEmail from '../components/account/CheckEmail.jsx'
import GoogleSignIn from '../components/account/GoogleSignIn.jsx'
import SignupForm from '../components/account/SignupForm.jsx'
import TextLink from '../components/account/TextLink.jsx'
import { google, signup } from '../data/account.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { accountTypeFrom } from '../lib/account.js'
import { homeFor } from '../lib/appAreas.js'
import { LOGIN_PATH, loginPath, safeNextPath } from '../lib/nextPath.js'
import useSession from '../session/useSession.js'

/**
 * /signup: create a talent or NGO account, then "Check your email". The confirmation link
 * signs the person in (see /verify-email). /signup?as=ngo starts with the NGO card chosen, and
 * ?email= fills in the address. With ?next= (a page on this site, such as a team invite) the
 * confirmation link and the log-in link lead back there instead of to onboarding.
 * With Google set up, "Sign up with Google" comes first; Google sign-ups choose their type on
 * /welcome (with the NGO card chosen there too for ?as=ngo).
 * Someone already signed in goes on to `next`, otherwise to their own area.
 */
export default function Signup() {
  usePageMeta(signup.meta)
  const session = useSession()
  const [params] = useSearchParams()
  const next = safeNextPath(params.get('next'))
  const headingRef = useRef(null)
  // The details last sent (without the password), kept for "Start again".
  const [details, setDetails] = useState(null)
  const [sent, setSent] = useState(false)
  const stepChanged = useRef(false)

  // Each step replaces the other, so focus moves to the new heading (not on the first visit).
  useEffect(() => {
    if (stepChanged.current) headingRef.current?.focus()
    stepChanged.current = true
  }, [sent])

  if (session.status === 'signedIn') {
    return <Navigate to={next ?? homeFor(session.user.accountType)} replace />
  }

  if (sent) {
    return <CheckEmail email={details.email} next={next} headingRef={headingRef} onStartAgain={() => setSent(false)} />
  }

  const initialValues = details ?? {
    accountType: accountTypeFrom(params.get('as')),
    name: '',
    email: params.get('email')?.trim() ?? '',
    ageConfirmed: false,
    acceptedTerms: false,
  }

  return (
    <AccountPage
      eyebrow={signup.eyebrow}
      heading={signup.heading}
      intro={signup.intro}
      headingRef={headingRef}
      wide
      after={
        <p className="text-sm text-fg-muted">
          {signup.haveAccount} <TextLink to={next ? loginPath({ pathname: next }) : LOGIN_PATH}>{signup.login}</TextLink>
        </p>
      }
    >
      <GoogleSignIn label={google.signUp} accountType={params.get('as')} next={next} />
      <SignupForm
        initialValues={initialValues}
        next={next}
        onSignedUp={(values) => {
          setDetails(values)
          setSent(true)
        }}
      />
    </AccountPage>
  )
}
