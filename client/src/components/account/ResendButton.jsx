import { RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { checkEmail } from '../../data/account.js'
import { requestProblem, RESEND_WAIT_SECONDS, resendConfirmation } from '../../lib/account.js'
import Button from '../forms/Button.jsx'

/**
 * "Send the link again" for the confirmation email sent to `email` (leading on to `next`, as the
 * first one did). It waits a minute after
 * each email (the server's limit), counting down beside the button; only "Sent" and problems
 * are announced, so screen readers do not hear every second.
 */
export default function ResendButton({ email, next }) {
  const [wait, setWait] = useState(RESEND_WAIT_SECONDS)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [problem, setProblem] = useState(null)

  useEffect(() => {
    if (wait <= 0) return undefined
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  async function resend() {
    setSending(true)
    setSent(false)
    setProblem(null)
    try {
      await resendConfirmation(email, { next })
      setSent(true)
      setWait(RESEND_WAIT_SECONDS)
    } catch (error) {
      setProblem(requestProblem(error))
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <Button
        variant="secondary"
        icon={RotateCw}
        onClick={resend}
        loading={sending}
        loadingLabel={checkEmail.resending}
        disabled={wait > 0}
        className="w-full sm:w-auto"
      >
        {checkEmail.resend}
      </Button>
      {wait > 0 && (
        <p className="mt-3 text-sm text-fg-muted">
          {checkEmail.waitBefore} {wait} {checkEmail.waitAfter}
        </p>
      )}
      {/* Always in the page, so the message is announced when it appears. */}
      <p role="status" className="text-sm font-semibold text-leaf">
        {sent && <span className="mt-2 block">{checkEmail.resent}</span>}
      </p>
      {problem && (
        <p role="alert" className="mt-2 text-sm font-semibold text-madder">
          {problem}
        </p>
      )}
    </div>
  )
}
