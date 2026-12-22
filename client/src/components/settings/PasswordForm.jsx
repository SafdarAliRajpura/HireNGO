import { KeyRound } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { newPassword as newPasswordCopy } from '../../data/account.js'
import { settings } from '../../data/settings.js'
import { changePassword, passwordChangeFailure, validatePasswordChange } from '../../lib/settings.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import CheckboxField from '../forms/CheckboxField.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import PasswordField from '../forms/PasswordField.jsx'
import DoneMessage from './DoneMessage.jsx'

const copy = settings.password

/**
 * Changing the password: the current one, the new one and whether to sign out the other
 * devices (on by default). onChanged(signedOutOthers) runs once it is saved, so the list of
 * devices can catch up. The server emails the person to say the password changed.
 */
export default function PasswordForm({ email, onChanged }) {
  const { refresh } = useSession()
  const currentId = useId()
  const nextId = useId()
  const summaryRef = useRef(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [signOutOthers, setSignOutOthers] = useState(true)
  const [errors, setErrors] = useState({}) // { current, next }: a message, or null
  const [failure, setFailure] = useState(null)
  const [done, setDone] = useState('')
  const [saving, setSaving] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  const summary = [
    ...(errors.current ? [{ id: currentId, message: errors.current }] : []),
    ...(errors.next ? [{ id: nextId, message: errors.next }] : []),
    ...(failure ? [{ message: failure }] : []),
  ]

  function fail(fields, message) {
    setErrors(fields)
    setFailure(message)
    setFailedAttempts((count) => count + 1)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setDone('')
    const problems = validatePasswordChange({ currentPassword, newPassword })
    if (Object.keys(problems).length > 0) {
      fail(problems, null)
      return
    }

    setSaving(true)
    try {
      await changePassword({ currentPassword, newPassword, signOutOthers })
      setErrors({})
      setFailure(null)
      setCurrentPassword('')
      setNewPassword('')
      setDone(signOutOthers ? copy.doneSignedOut : copy.done)
      onChanged?.(signOutOthers)
    } catch (failed) {
      if (failed.status === 401) {
        refresh()
        return
      }
      const { fields, message } = passwordChangeFailure(failed)
      fail(fields, message)
    } finally {
      setSaving(false)
    }
  }

  function clearError(field) {
    if (errors[field]) setErrors((current) => ({ ...current, [field]: null }))
    setDone('')
  }

  return (
    <>
      <ErrorSummary ref={summaryRef} errors={summary} title={settings.failedTitle} className="mb-6" />
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {/* Tells password managers which account the new password belongs to. */}
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <PasswordField
          id={currentId}
          label={copy.current.label}
          name="current-password"
          autoComplete="current-password"
          required
          value={currentPassword}
          onChange={(event) => {
            setCurrentPassword(event.target.value)
            clearError('current')
          }}
          error={errors.current}
        />
        <PasswordField
          id={nextId}
          label={copy.next.label}
          hint={newPasswordCopy.hint}
          name="new-password"
          autoComplete="new-password"
          required
          value={newPassword}
          onChange={(event) => {
            setNewPassword(event.target.value)
            clearError('next')
          }}
          error={errors.next}
        />
        <CheckboxField
          label={copy.signOutOthers.label}
          hint={copy.signOutOthers.hint}
          name="sign-out-others"
          checked={signOutOthers}
          onChange={(event) => setSignOutOthers(event.target.checked)}
        />
        <Button type="submit" icon={KeyRound} loading={saving} loadingLabel={copy.submitting}>
          {copy.submit}
        </Button>
        <DoneMessage>{done}</DoneMessage>
      </form>
    </>
  )
}
