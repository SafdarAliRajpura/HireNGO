import { useEffect } from 'react'
import useSession from '../session/useSession.js'
import useApi from './useApi.js'

/**
 * useApi for a signed-in page. When the session has lapsed (401) it refreshes the session, and
 * RequireAccount then sends the person to log in. Everything else is as useApi returns it.
 */
export default function useAccountApi(path) {
  const result = useApi(path)
  const { refresh } = useSession()
  const lapsed = result.error?.status === 401

  useEffect(() => {
    if (lapsed) refresh()
  }, [lapsed, refresh])

  return result
}
