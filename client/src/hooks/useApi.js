import { useCallback, useEffect, useState } from 'react'
import { getJson } from '../lib/api.js'

/**
 * Loads /api/v1<path> and reloads whenever the path changes. A newer request cancels the older one.
 * status is 'loading', 'success' or 'error'. While a new path loads, data keeps the last
 * response and dataPath says which path it came from, so a page can keep showing it instead
 * of flashing empty. retry() loads the same path again.
 */
export default function useApi(path) {
  const [attempt, setAttempt] = useState(0)
  // The last settled request: which one it was (requestKey), and its data or error.
  const [result, setResult] = useState({ requestKey: null, data: null, dataPath: null, error: null })
  const requestKey = `${attempt}:${path}`

  useEffect(() => {
    const controller = new AbortController()
    getJson(path, { signal: controller.signal })
      .then((data) => setResult({ requestKey, data, dataPath: path, error: null }))
      .catch((error) => {
        if (controller.signal.aborted) return
        setResult((prev) => ({ ...prev, requestKey, error }))
      })
    return () => controller.abort()
  }, [path, requestKey])

  const retry = useCallback(() => setAttempt((count) => count + 1), [])

  let status = 'loading'
  if (result.requestKey === requestKey) status = result.error ? 'error' : 'success'

  return {
    status,
    data: result.data,
    dataPath: result.dataPath,
    error: status === 'error' ? result.error : null,
    retry,
  }
}
