import { KeyRound } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { newPassword, resetPassword as copy } from '../../data/account.js'
import { newPasswordProblem, passwordRefusal, requestProblem, resetPassword } from '../../lib/account.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import PasswordField from '../forms/PasswordField.jsx'

/**
 * The new password field from a reset link. onDone() runs once the password is saved;
 * onExpired() when the server says the link no longer works.
 */
export default function ResetPasswordForm({ token, onDone, onExpired }) {
  const passwordId = useId()
  const summaryRef = useRef(null)
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null) // about the password
  const [failure, setFailure] = useState(null) // about no field in particular
  const [saving, setSaving] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  const summary = [
    ...(error ? [{ id: passwordId, message: error }] : []),
    ...(failure ? [{ message: failure }] : []),
  ]

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return

    const problem = newPasswordProblem(password)
    setError(problem)
    setFailure(null)
    if (problem) {
      setFailedAttempts((count) => count + 1)
      return
    }

    setSaving(true)
    try {
      await resetPassword(token, password)
      onDone()
    } catch (failed) {
      if (failed.code === 'INVALID_TOKEN') {
        onExpired()
        return
      }
      const refusal = passwordRefusal(failed)
      setError(refusal)
      setFailure(refusal ? null : requestProblem(failed))
      setFailedAttempts((count) => count + 1)
      setSaving(false)
    }
  }

  return (
    <>
      <ErrorSummary ref={summaryRef} errors={summary} className="mb-6" />
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <PasswordField
          id={passwordId}
          label={copy.field.label}
          hint={newPassword.hint}
          name="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (error) setError(null)
          }}
          error={error}
        />
        <Button type="submit" icon={KeyRound} loading={saving} loadingLabel={copy.submitting} className="w-full">
          {copy.submit}
        </Button>
      </form>
    </>
  )
}
