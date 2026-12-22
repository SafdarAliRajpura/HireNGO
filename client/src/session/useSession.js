import { createContext, useContext, useEffect } from 'react'

export const SessionContext = createContext(null)

/**
 * The signed-in account, loaded from /api/v1/session the first time any component asks.
 * status: 'loading', 'signedIn', 'signedOut', 'suspended' or 'error'.
 * user: the account's public fields while signed in, otherwise null.
 * byUser: true once the person has signed out here themselves.
 * refresh(): loads it again (after signing in, say) and resolves with the new state.
 * signOut(): ends the session on the server; throws ApiError if that fails.
 * signOutEverywhere(): ends every session of the account, this one too; throws like signOut.
 */
export default function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession must be used inside <SessionProvider>.')

  const { status, refresh } = session
  useEffect(() => {
    if (status === 'idle') refresh()
  }, [status, refresh])

  return status === 'idle' ? { ...session, status: 'loading' } : session
}
