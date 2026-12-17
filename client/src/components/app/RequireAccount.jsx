import { Navigate, useLocation } from 'react-router'
import { appShell } from '../../data/appAreas.js'
import { homeFor } from '../../lib/appAreas.js'
import { LOGIN_PATH, loginPath } from '../../lib/nextPath.js'
import useSession from '../../session/useSession.js'
import SessionProblem from './SessionProblem.jsx'
import ShellLoader from './ShellLoader.jsx'

/**
 * Lets only accounts of the area's type in.
 * - Signed out: off to the login page, with a link back here (unless they just signed out).
 * - Another account type: off to that account's own home.
 * - Suspended, or the account could not be loaded: a message instead of the area.
 */
export default function RequireAccount({ area, children }) {
  const { status, user, byUser } = useSession()
  const location = useLocation()

  if (status === 'loading') return <ShellLoader label={appShell.problems.loading} />
  if (status === 'signedOut') {
    return byUser ? (
      <Navigate to={LOGIN_PATH} replace state={{ signedOut: true }} />
    ) : (
      <Navigate to={loginPath(location)} replace />
    )
  }
  if (status === 'suspended') return <SessionProblem kind="suspended" />
  if (status === 'error') return <SessionProblem kind="error" />
  if (user.accountType !== area.accountType) return <Navigate to={homeFor(user.accountType)} replace />

  return children
}
