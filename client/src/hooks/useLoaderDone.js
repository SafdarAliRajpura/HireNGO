import { useSyncExternalStore } from 'react'
import { loaderGate } from '../components/layout/loaderGate.js'

function getSnapshot() {
  return !loaderGate.isActive()
}

function getServerSnapshot() {
  return true
}

/**
 * False while the loading screen covers the page, then true for good. Entrances that play
 * on mount wait for it, so they happen in view instead of hidden behind the loader.
 */
export default function useLoaderDone() {
  return useSyncExternalStore(loaderGate.subscribe, getSnapshot, getServerSnapshot)
}
