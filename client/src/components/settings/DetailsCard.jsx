import { Check } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { settings } from '../../data/settings.js'
import { requestProblem } from '../../lib/account.js'
import { nameProblem, saveName, tidyName } from '../../lib/settings.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import TextField from '../forms/TextField.jsx'
import DoneMessage from './DoneMessage.jsx'
import SettingsCard from './SettingsCard.jsx'

const copy = settings.details

/**
 * "Your details": the name, which can be changed here, and the email address the person signs
 * in with. Saving refreshes the session, so the top bar shows the new name at once.
 */
export default function DetailsCard({ user }) {
  const { refresh } = useSession()
  const nameId = useId()
  const summaryRef = useRef(null)
  const [name, setName] = useState(user.name ?? '')
  const [error, setError] = useState(null) // about the name
  const [failure, setFailure] = useState(null) // about no field in particular
  const [done, setDone] = useState('')
  const [saving, setSaving] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  const summary = [...(error ? [{ id: nameId, message: error }] : []), ...(failure ? [{ message: failure }] : [])]

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setDone('')
    setFailure(null)
    const problem = nameProblem(name)
    setError(problem)
    if (problem) {
      setFailedAttempts((count) => count + 1)
      return
    }
    if (tidyName(name) === user.name) {
      setName(user.name)
      setDone(copy.unchanged)
      return
    }

    setSaving(true)
    try {
      const saved = await saveName(name)
      setName(saved.name)
      setDone(copy.saved)
      refresh()
    } catch (failed) {
      if (failed.status === 401) {
        refresh()
        return
      }
      const fieldError = failed.fields?.name ?? null
      setError(fieldError)
      setFailure(fieldError ? null : requestProblem(failed))
      setFailedAttempts((count) => count + 1)
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingsCard heading={copy.heading}>
      <ErrorSummary ref={summaryRef} errors={summary} title={settings.failedTitle} className="mb-6" />
      <form noValidate onSubmit={handleSubmit}>
        <TextField
          id={nameId}
          label={copy.name.label}
          hint={copy.name.hint}
          name="name"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setDone('')
            if (error) setError(null)
          }}
          error={error}
        />
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <Button type="submit" icon={Check} loading={saving} loadingLabel={copy.submitting}>
            {copy.submit}
          </Button>
          <DoneMessage>{done}</DoneMessage>
        </div>
      </form>

      <div className="mt-6 border-t border-dashed border-border pt-6">
        <p className="text-sm font-semibold text-fg">{copy.email.label}</p>
        <p className="mt-1 break-all text-fg">{user.email}</p>
        <p className="mt-1 text-sm text-fg-muted">{copy.email.note}</p>
      </div>
    </SettingsCard>
  )
}
