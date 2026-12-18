import { LayoutDashboard, LogOut } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { areaRoots } from '../../data/areaRoots.js'
import { navbar } from '../../data/navbar.js'
import useSession from '../../session/useSession.js'
import useSignOut from '../../session/useSignOut.js'
import Avatar from '../app/Avatar.jsx'
import Button from '../forms/Button.jsx'
import ButtonLink from '../ui/ButtonLink.jsx'

/**
 * The account part of the mobile menu: Log in and Sign up for visitors; for someone signed in,
 * who they are, their workroom and Sign out. After signing out, focus moves to Log in, so it
 * stays inside the open menu, and a live region says so.
 */
export default function MenuAccount() {
  const { status, user } = useSession()
  const rootRef = useRef(null)
  const [signedOutHere, setSignedOutHere] = useState(false)
  const { state, signOut } = useSignOut(() => setSignedOutHere(true))
  const copy = navbar.account
  const signedIn = status === 'signedIn'
  const workroom = signedIn ? areaRoots[user.accountType] : null

  useEffect(() => {
    if (signedOutHere && status === 'signedOut') rootRef.current?.querySelector('a')?.focus()
  }, [signedOutHere, status])

  if (status === 'loading') return <div aria-hidden="true" className="min-h-12" />

  return (
    <div ref={rootRef}>
      {signedIn ? (
        <>
          <div className="flex items-center gap-3">
            <Avatar user={user} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              {copy.types[user.accountType] && (
                <p className="truncate text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
                  {copy.types[user.accountType]}
                </p>
              )}
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:flex">
            {workroom && (
              <ButtonLink to={workroom} variant="primary">
                <LayoutDashboard className="size-4" />
                {copy.workroom}
              </ButtonLink>
            )}
            <Button
              variant="secondary"
              icon={LogOut}
              loading={state === 'busy'}
              loadingLabel={copy.signingOut}
              onClick={signOut}
            >
              {copy.signOut}
            </Button>
          </div>
          <p aria-live="polite" className="text-sm text-madder">
            {state === 'failed' && <span className="mt-2 block">{copy.signOutFailed}</span>}
          </p>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <ButtonLink to={copy.logIn.to} variant="secondary">
            {copy.logIn.label}
          </ButtonLink>
          <ButtonLink to={copy.signUp.to} variant="primary">
            {copy.signUp.label}
          </ButtonLink>
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {signedOutHere && !signedIn ? copy.signedOut : ''}
      </p>
    </div>
  )
}
