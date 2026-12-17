import { MailCheck, PenLine, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import AccountPage from '../components/account/AccountPage.jsx'
import EmailRequestForm from '../components/account/EmailRequestForm.jsx'
import TextLink from '../components/account/TextLink.jsx'
import Button from '../components/forms/Button.jsx'
import { forgotPassword } from '../data/account.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { requestPasswordReset } from '../lib/account.js'
import { LOGIN_PATH } from '../lib/nextPath.js'

/**
 * /forgot-password: asks for a reset link. The answer is the same whether or not the address
 * has an account, so nobody can use this page to find out who has signed up.
 */
export default function ForgotPassword() {
  usePageMeta(forgotPassword.meta)
  const headingRef = useRef(null)
  const [sentTo, setSentTo] = useState(null)
  const stepChanged = useRef(false)

  useEffect(() => {
    if (stepChanged.current) headingRef.current?.focus()
    stepChanged.current = true
  }, [sentTo])

  const back = (
    <p className="text-sm text-fg-muted">
      <TextLink to={LOGIN_PATH}>{forgotPassword.login}</TextLink>
    </p>
  )

  if (sentTo) {
    const { sent } = forgotPassword
    return (
      <AccountPage
        eyebrow={sent.eyebrow}
        heading={sent.heading}
        headingRef={headingRef}
        intro={
          <>
            {sent.before} <strong className="font-semibold break-all text-fg">{sentTo}</strong>
            {sent.after}
          </>
        }
        after={back}
      >
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent-ink"
          >
            <MailCheck className="size-5" />
          </span>
          <p className="text-fg-muted">{sent.spam}</p>
        </div>
        <Button variant="secondary" icon={PenLine} onClick={() => setSentTo(null)} className="mt-6 w-full sm:w-auto">
          {sent.tryAgain}
        </Button>
      </AccountPage>
    )
  }

  return (
    <AccountPage
      eyebrow={forgotPassword.eyebrow}
      heading={forgotPassword.heading}
      headingRef={headingRef}
      intro={forgotPassword.intro}
      after={back}
    >
      <EmailRequestForm
        request={requestPasswordReset}
        onSent={setSentTo}
        submit={forgotPassword.submit}
        submitting={forgotPassword.submitting}
        icon={Send}
      />
    </AccountPage>
  )
}
