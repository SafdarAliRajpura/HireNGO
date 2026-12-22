import { LogOut } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { settings } from '../../data/settings.js'
import { requestProblem } from '../../lib/account.js'
import { deviceFailure, deviceName, signOutDevice } from '../../lib/settings.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import DeviceRow from './DeviceRow.jsx'
import SettingsCard from './SettingsCard.jsx'

const copy = settings.devices
const ACTION_BUTTON = 'text-sm'

/**
 * "Where you are signed in": every device with a session, this one first, each of the others
 * with a Sign out button, then "Sign out everywhere", which asks first. sessions comes from
 * GET /me/security; onChange(sessions) takes the list as it is after a sign-out. Signing out
 * everywhere ends this session too, and the area then sends the person to log in.
 */
export default function DeviceList({ sessions, onChange }) {
  const { refresh, signOutEverywhere } = useSession()
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const questionRef = useRef(null)
  const everywhereId = useId()
  const returnFocus = useRef(false)
  const [busy, setBusy] = useState(null) // the session id being signed out, or 'everywhere'
  const [confirming, setConfirming] = useState(false)
  const [failure, setFailure] = useState(null)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  useEffect(() => {
    if (confirming) questionRef.current?.focus()
    else if (returnFocus.current) {
      returnFocus.current = false
      document.getElementById(everywhereId)?.focus()
    }
  }, [confirming, everywhereId])

  function fail(message) {
    setFailure(message)
    setFailedAttempts((count) => count + 1)
  }

  async function signOutOne(session) {
    if (busy) return
    const name = deviceName(session)
    setBusy(session.id)
    setFailure(null)
    try {
      onChange(await signOutDevice(session.id))
      setAnnouncement(copy.signedOut(name))
      // The row has gone, so focus goes back to the top of the card.
      headingRef.current?.focus()
    } catch (error) {
      if (error.status === 401) {
        refresh()
        return
      }
      const message = deviceFailure(error)
      if (message) fail(message)
      else {
        onChange(sessions.filter((item) => item.id !== session.id))
        setAnnouncement(copy.signedOut(name))
        headingRef.current?.focus()
      }
    } finally {
      setBusy(null)
    }
  }

  async function signOutAll() {
    if (busy) return
    setBusy('everywhere')
    setFailure(null)
    try {
      // On success the session ends and the area sends the person to log in.
      await signOutEverywhere()
    } catch (error) {
      setBusy(null)
      if (error.status === 401) {
        refresh()
        return
      }
      fail(requestProblem(error))
    }
  }

  function cancel() {
    returnFocus.current = true
    setConfirming(false)
  }

  const others = sessions.filter((session) => !session.current)

  return (
    <SettingsCard heading={copy.heading} intro={copy.intro} headingRef={headingRef}>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <ErrorSummary ref={summaryRef} errors={failure ? [{ message: failure }] : []} title={settings.failedTitle} className="mb-6" />
      <ul className="divide-y divide-dashed divide-border">
        {sessions.map((session) => (
          <DeviceRow key={session.id} session={session} busy={busy === session.id} onSignOut={() => signOutOne(session)} />
        ))}
      </ul>
      {others.length === 0 && <p className="mt-4 text-sm text-fg-muted">{copy.alone}</p>}

      <div className="mt-6 border-t border-dashed border-border pt-6">
        <h3 className="font-sans text-base font-bold tracking-normal text-fg">{copy.everywhere.heading}</h3>
        <p className="mt-1 text-sm text-fg-muted">{copy.everywhere.body}</p>
        {confirming ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-bg/60 p-4">
            <p ref={questionRef} tabIndex={-1} className="font-semibold text-fg focus:outline-none">
              {copy.everywhere.question}
            </p>
            <p className="mt-1 text-sm text-fg-muted">{copy.everywhere.detail}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                icon={LogOut}
                loading={busy === 'everywhere'}
                loadingLabel={copy.everywhere.working}
                onClick={signOutAll}
                className={ACTION_BUTTON}
              >
                {copy.everywhere.confirm}
              </Button>
              <Button variant="quiet" onClick={cancel} className={ACTION_BUTTON}>
                {copy.everywhere.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <Button
            id={everywhereId}
            variant="secondary"
            icon={LogOut}
            onClick={() => {
              setFailure(null)
              setConfirming(true)
            }}
            className={`mt-4 ${ACTION_BUTTON}`}
          >
            {copy.everywhere.action}
          </Button>
        )}
      </div>
    </SettingsCard>
  )
}
