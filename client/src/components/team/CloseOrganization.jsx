import { DoorClosed } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { team } from '../../data/team.js'
import { ORG_HOME_PATH, closeNameProblem, closeOrganization, teamFailure } from '../../lib/team.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import TextField from '../forms/TextField.jsx'

const copy = team.close

/**
 * The owner's "Close the organization" card. The button opens a confirmation that asks for the
 * organization's name; closing then goes back to the NGO home, which says it is closed. Cancel
 * puts focus back on the button.
 */
export default function CloseOrganization({ org }) {
  const { refresh } = useSession()
  const navigate = useNavigate()
  const headingId = useId()
  const openerId = useId()
  const questionId = useId()
  const nameId = useId()
  const summaryRef = useRef(null)
  const questionRef = useRef(null)
  const returnFocus = useRef(false)

  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState('')
  const [error, setError] = useState(null) // for the name field
  const [failure, setFailure] = useState(null) // for the request as a whole
  const [closing, setClosing] = useState(false)
  const [attempts, setAttempts] = useState(0)

  useEffect(() => {
    if (confirming) questionRef.current?.focus()
    else if (returnFocus.current) {
      returnFocus.current = false
      document.getElementById(openerId)?.focus()
    }
  }, [confirming, openerId])

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  function fail(fieldMessage, message) {
    setError(fieldMessage)
    setFailure(message)
    setAttempts((count) => count + 1)
  }

  function cancel() {
    returnFocus.current = true
    setConfirming(false)
    setTyped('')
    setError(null)
    setFailure(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (closing) return
    const problem = closeNameProblem(typed, org.name)
    if (problem) {
      fail(problem, null)
      return
    }
    setClosing(true)
    try {
      await closeOrganization(org.id, typed)
      navigate(ORG_HOME_PATH, { state: { closedOrganization: org.name } })
    } catch (failed) {
      if (failed.status === 401) {
        refresh()
        return
      }
      const { fields, message } = teamFailure(failed, ['name'])
      fail(fields.name ?? null, message)
      setClosing(false)
    }
  }

  const summary = [...(error ? [{ id: nameId, message: error }] : []), ...(failure ? [{ message: failure }] : [])]

  return (
    <section aria-labelledby={headingId} className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
      <h2 id={headingId} className="text-2xl leading-tight">
        {copy.heading}
      </h2>
      <p className="mt-2 max-w-2xl text-fg-muted">{copy.body}</p>

      {confirming ? (
        <div className="mt-6 rounded-2xl border-2 border-dashed border-madder/60 p-5 sm:p-6">
          <p id={questionId} ref={questionRef} tabIndex={-1} className="text-lg font-semibold text-fg focus:outline-none">
            {copy.question(org.name)}
          </p>
          <p className="mt-1 text-sm text-fg-muted">{copy.detail}</p>
          <ErrorSummary ref={summaryRef} errors={summary} title={team.failedTitle} className="mt-5" />
          <form noValidate onSubmit={handleSubmit} aria-labelledby={questionId} className="mt-5 space-y-5">
            <TextField
              id={nameId}
              label={copy.nameLabel}
              hint={copy.nameHint(org.name)}
              name="organization-name"
              autoComplete="off"
              spellCheck={false}
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value)
                setError(null)
              }}
              error={error}
              className="max-w-md"
            />
            <div className="flex flex-wrap gap-3">
              <Button type="submit" loading={closing} loadingLabel={copy.working}>
                {copy.confirm}
              </Button>
              <Button variant="quiet" onClick={cancel}>
                {copy.cancel}
              </Button>
            </div>
          </form>
        </div>
      ) : (
        <Button id={openerId} variant="secondary" icon={DoorClosed} onClick={() => setConfirming(true)} className="mt-6">
          {copy.action}
        </Button>
      )}
    </section>
  )
}
