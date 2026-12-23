import { createContext, useContext, useEffect } from 'react'

export const SavedRolesContext = createContext(null)

/**
 * The roles the signed-in job seeker or volunteer has saved, loaded from /api/v1/me/saved/ids
 * the first time a component asks.
 * status: 'off' (no job seeker signed in), 'idle', 'loading', 'ready' or 'error'.
 * isSaved(id) and isBusy(id): whether a role is saved, and whether a change to it is on its way.
 * toggle(role): saves the role ({ _id, title }) or unsaves it, at once on screen; a failure
 *   puts it back and says why.
 * load(): loads the list again (after an error, say).
 * count and limit: how many are saved, and how many may be.
 */
export default function useSavedRoles() {
  const saved = useContext(SavedRolesContext)
  if (!saved) throw new Error('useSavedRoles must be used inside <SavedRolesProvider>.')

  const { status, load } = saved
  useEffect(() => {
    if (status === 'idle') load()
  }, [status, load])

  return saved
}
