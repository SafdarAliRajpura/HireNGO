import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import SavedNotice from '../components/saved/SavedNotice.jsx'
import { savedRoles } from '../data/savedRoles.js'
import { getJson, sendJson } from '../lib/api.js'
import { SAVED_IDS_API, savedFailure, savedRolePath } from '../lib/savedRoles.js'
import useSession from '../session/useSession.js'
import { SavedRolesContext } from './useSavedRoles.js'

const NONE = new Set()

function withRole(ids, id, saved) {
  const next = new Set(ids)
  if (saved) next.add(id)
  else next.delete(id)
  return next
}

/**
 * Holds which roles the signed-in job seeker has saved, for every save button on the page
 * (docs/MVP_SPEC.md, A4 and T-12). Nothing loads until a button asks, and only for a talent
 * account; signing out or in as someone else starts afresh. After each save or unsave a short
 * notice says what happened, with a link to the saved roles.
 */
export default function SavedRolesProvider({ children }) {
  const { status: sessionStatus, user, refresh } = useSession()
  const owner = sessionStatus === 'signedIn' && user?.accountType === 'talent' ? user.id : null

  const [store, setStore] = useState({ owner: null, status: 'idle', ids: NONE, limit: null })
  const [busy, setBusy] = useState(NONE)
  const [notice, setNotice] = useState(null)
  const ownerRef = useRef(owner)
  const loadingFor = useRef(null)

  useEffect(() => {
    ownerRef.current = owner
  }, [owner])

  // What another account loaded is never shown.
  const current =
    owner && store.owner === owner ? store : { owner, status: owner ? 'idle' : 'off', ids: NONE, limit: null }

  const load = useCallback(() => {
    if (!owner || loadingFor.current === owner) return
    loadingFor.current = owner
    setStore({ owner, status: 'loading', ids: NONE, limit: null })
    getJson(SAVED_IDS_API)
      .then(
        ({ ids, limit }) => {
          if (ownerRef.current === owner) setStore({ owner, status: 'ready', ids: new Set(ids), limit })
        },
        (error) => {
          if (ownerRef.current !== owner) return
          setStore({ owner, status: 'error', ids: NONE, limit: null })
          if (error.status === 401) refresh()
        },
      )
      .finally(() => {
        if (loadingFor.current === owner) loadingFor.current = null
      })
  }, [owner, refresh])

  const dismiss = useCallback(() => setNotice(null), [])

  const toggle = useCallback(
    async (role) => {
      if (!owner || current.status !== 'ready') return
      const id = String(role._id)
      if (busy.has(id)) return
      const wasSaved = current.ids.has(id)
      const update = (saved) =>
        setStore((prev) => (prev.owner === owner ? { ...prev, ids: withRole(prev.ids, id, saved) } : prev))

      update(!wasSaved)
      setBusy((prev) => withRole(prev, id, true))
      try {
        await sendJson(savedRolePath(id), {}, { method: wasSaved ? 'DELETE' : 'PUT' })
        const { notices } = savedRoles
        setNotice({
          key: Date.now(),
          tone: 'done',
          text: wasSaved ? notices.removed(role.title) : notices.saved(role.title),
          link: !wasSaved,
        })
      } catch (error) {
        update(wasSaved)
        setNotice({ key: Date.now(), tone: 'error', text: savedFailure(error), link: false })
        if (error.status === 401) refresh()
      } finally {
        setBusy((prev) => withRole(prev, id, false))
      }
    },
    [owner, current.status, current.ids, busy, refresh],
  )

  const value = useMemo(
    () => ({
      status: current.status,
      count: current.ids.size,
      limit: current.limit,
      isSaved: (id) => current.ids.has(String(id)),
      isBusy: (id) => busy.has(String(id)),
      toggle,
      load,
    }),
    [current.status, current.ids, current.limit, busy, toggle, load],
  )

  return (
    <SavedRolesContext.Provider value={value}>
      {children}
      <SavedNotice notice={notice} onDismiss={dismiss} />
    </SavedRolesContext.Provider>
  )
}
