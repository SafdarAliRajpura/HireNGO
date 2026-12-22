import { useCallback, useMemo, useRef, useState } from 'react'
import { getJson, sendJson } from '../lib/api.js'
import { SessionContext } from './useSession.js'

const IDLE = { status: 'idle', user: null, error: null }

/** Turns the answer from /api/v1/session (or its error) into session state. */
function toState(result) {
  if (result.user) return { status: 'signedIn', user: result.user, error: null }
  const { error } = result
  if (!error || error.status === 401) return { status: 'signedOut', user: null, error: null }
  if (error.code === 'ACCOUNT_SUSPENDED') return { status: 'suspended', user: null, error }
  return { status: 'error', user: null, error }
}

/**
 * Holds the signed-in account for the whole app. Nothing is fetched until a component calls
 * useSession(); the navbar does, so every page asks once. It asks /api/v1/session, which
 * answers a visitor with { user: null } rather than a 401, so public pages log no error.
 */
export default function SessionProvider({ children }) {
  const [state, setState] = useState(IDLE)
  // The request in flight, shared by everyone who asks while it runs.
  const pending = useRef(null)

  const refresh = useCallback(() => {
    if (pending.current) return pending.current
    setState((current) => (current.status === 'signedIn' ? current : { ...IDLE, status: 'loading' }))
    pending.current = getJson('/session')
      .then(({ user }) => ({ user }), (error) => ({ error }))
      .then((result) => {
        pending.current = null
        const next = toState(result)
        setState(next)
        return next
      })
    return pending.current
  }, [])

  // byUser tells the signed-in areas not to offer a way back to the page they were on.
  const signOut = useCallback(async () => {
    await sendJson('/auth/sign-out')
    setState({ status: 'signedOut', user: null, error: null, byUser: true })
  }, [])

  // Ends every session of the account, this one included (settings, docs/MVP_SPEC.md 6.1).
  const signOutEverywhere = useCallback(async () => {
    await sendJson('/auth/revoke-sessions')
    setState({ status: 'signedOut', user: null, error: null, byUser: true })
  }, [])

  const value = useMemo(
    () => ({ ...state, refresh, signOut, signOutEverywhere }),
    [state, refresh, signOut, signOutEverywhere],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
