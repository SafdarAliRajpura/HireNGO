/**
 * The navbar's call-to-action buttons for the person looking at them. Visitors, and everyone
 * while the session is still loading, get each action's `to`. A signed-in account gets the
 * `signedIn` entry for its type instead, and an action with a `signedIn` map that leaves the type
 * out is hidden: "Post a Job" is for NGOs, so job seekers and staff do not see it.
 */
export function navActions(actions, session) {
  if (session.status !== 'signedIn') return actions
  const type = session.user?.accountType

  return actions.flatMap((action) => {
    if (!action.signedIn) return [action]
    const to = action.signedIn[type]
    return to ? [{ ...action, to }] : []
  })
}
