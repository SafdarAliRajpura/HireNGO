import { LogIn, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import AccountPage from '../components/account/AccountPage.jsx'
import ResetPasswordForm from '../components/account/ResetPasswordForm.jsx'
import ButtonLink from '../components/ui/ButtonLink.jsx'
import { resetPassword } from '../data/account.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { FORGOT_PASSWORD_PATH } from '../lib/account.js'
import { LOGIN_PATH } from '../lib/nextPath.js'

/**
 * /reset-password: where a reset link lands. The server adds ?token=… for a link that works and
 * ?error=INVALID_TOKEN for one that has expired or been used.
 */
export default function ResetPassword() {
  usePageMeta(resetPassword.meta)
  const [params] = useSearchParams()
  const token = params.get('token')
  const headingRef = useRef(null)
  const [step, setStep] = useState(token && !params.get('error') ? 'form' : 'expired')
  const stepChanged = useRef(false)

  useEffect(() => {
    if (stepChanged.current) headingRef.current?.focus()
    stepChanged.current = true
  }, [step])

  if (step === 'done') {
    const { done } = resetPassword
    return (
      <AccountPage eyebrow={done.eyebrow} heading={done.heading} headingRef={headingRef} intro={done.intro}>
        <ButtonLink to={LOGIN_PATH} className="w-full">
          <LogIn aria-hidden="true" className="size-4 shrink-0" />
          {done.login}
        </ButtonLink>
      </AccountPage>
    )
  }

  if (step === 'expired') {
    const { invalid } = resetPassword
    return (
      <AccountPage eyebrow={invalid.eyebrow} heading={invalid.heading} headingRef={headingRef} intro={invalid.intro}>
        <ButtonLink to={FORGOT_PASSWORD_PATH} className="w-full">
          <Send aria-hidden="true" className="size-4 shrink-0" />
          {invalid.action}
        </ButtonLink>
      </AccountPage>
    )
  }

  return (
    <AccountPage
      eyebrow={resetPassword.eyebrow}
      heading={resetPassword.heading}
      headingRef={headingRef}
      intro={resetPassword.intro}
    >
      <ResetPasswordForm token={token} onDone={() => setStep('done')} onExpired={() => setStep('expired')} />
    </AccountPage>
  )
}
