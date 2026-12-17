import { Send } from 'lucide-react'
import { useRef, useState } from 'react'
import { verifyEmail } from '../../data/account.js'
import { resendConfirmation } from '../../lib/account.js'
import { LOGIN_PATH } from '../../lib/nextPath.js'
import AccountPage from './AccountPage.jsx'
import EmailRequestForm from './EmailRequestForm.jsx'
import TextLink from './TextLink.jsx'

/**
 * A confirmation link that has expired (expired) or does not work, with a form for a fresh one.
 * The answer reads the same whether or not the address has an account waiting.
 */
export default function ConfirmLinkProblem({ expired }) {
  const copy = expired ? verifyEmail.expired : verifyEmail.invalid
  const statusRef = useRef(null)
  const [sentTo, setSentTo] = useState(null)

  function handleSent(email) {
    setSentTo(email)
    // The form gives way to the answer, so focus goes to it.
    requestAnimationFrame(() => statusRef.current?.focus())
  }

  return (
    <AccountPage
      eyebrow={copy.eyebrow}
      heading={copy.heading}
      intro={copy.intro}
      after={
        <p className="text-sm text-fg-muted">
          <TextLink to={LOGIN_PATH}>{verifyEmail.login}</TextLink>
        </p>
      }
    >
      {sentTo ? (
        <p ref={statusRef} tabIndex={-1} role="status" className="text-fg focus:outline-none">
          {verifyEmail.resend.sentBefore} <strong className="font-semibold break-all">{sentTo}</strong>{' '}
          {verifyEmail.resend.sentAfter}
        </p>
      ) : (
        <EmailRequestForm
          request={resendConfirmation}
          onSent={handleSent}
          submit={verifyEmail.resend.submit}
          submitting={verifyEmail.resend.submitting}
          icon={Send}
        />
      )}
    </AccountPage>
  )
}
