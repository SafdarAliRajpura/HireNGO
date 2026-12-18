import { SiGoogle } from '@icons-pack/react-simple-icons'
import { useState } from 'react'
import { google } from '../../data/account.js'
import useApi from '../../hooks/useApi.js'
import { startGoogleSignIn } from '../../lib/account.js'
import Button from '../forms/Button.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'

/**
 * "Continue with Google" above an email form, with an "or" line under it. It shows only when the
 * server has Google sign-in set up, so nothing appears while that is being asked or if the
 * answer fails. label: the button's text. accountType and next shape where Google returns the
 * person (see googleSignInBody).
 */
export default function GoogleSignIn({ label, accountType, next }) {
  const options = useApi('/sign-in-options')
  const [opening, setOpening] = useState(false)
  const [failed, setFailed] = useState(false)

  if (options.status !== 'success' || !options.data.google) return null

  async function handleClick() {
    if (opening) return
    setOpening(true)
    setFailed(false)
    try {
      // The page leaves for Google, so the button keeps its spinner until it does.
      await startGoogleSignIn({ accountType, next })
    } catch {
      setFailed(true)
      setOpening(false)
    }
  }

  return (
    <div className="mb-6">
      <Button
        variant="secondary"
        loading={opening}
        loadingLabel={google.opening}
        onClick={handleClick}
        className="w-full"
      >
        {!opening && <SiGoogle aria-hidden="true" className="size-4 shrink-0" color="default" />}
        {label}
      </Button>
      {failed && (
        <div role="alert">
          <FieldMessage kind="error">{google.failed}</FieldMessage>
        </div>
      )}
      <p className="mt-6 flex items-center gap-3 text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase">
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        {google.or}
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </p>
    </div>
  )
}
