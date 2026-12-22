import { Mail } from 'lucide-react'
import { useState } from 'react'
import { settings } from '../../data/settings.js'
import { requestPasswordReset, requestProblem } from '../../lib/account.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import DoneMessage from './DoneMessage.jsx'

const copy = settings.password.google

/**
 * For an account made with Google, which has no password: a button that emails a link to set
 * one. It is the password reset link, which adds a password to an account that has none. The
 * button stays after sending, so focus is not lost and another link can be asked for.
 */
export default function PasswordLink({ email }) {
  const [state, setState] = useState('idle') // 'idle' | 'sending' | 'sent'
  const [failure, setFailure] = useState(null)

  async function send() {
    if (state === 'sending') return
    setState('sending')
    setFailure(null)
    try {
      await requestPasswordReset(email)
      setState('sent')
    } catch (failed) {
      setFailure(requestProblem(failed))
      setState('idle')
    }
  }

  return (
    <>
      <ErrorSummary errors={failure ? [{ message: failure }] : []} title={settings.failedTitle} className="mb-6" />
      <p className="text-fg-muted">{copy.body}</p>
      <Button variant="secondary" icon={Mail} loading={state === 'sending'} loadingLabel={copy.sending} onClick={send} className="mt-5">
        {copy.action}
      </Button>
      <DoneMessage className="mt-4">{state === 'sent' ? copy.sent(email) : ''}</DoneMessage>
    </>
  )
}
