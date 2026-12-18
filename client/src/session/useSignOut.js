import { useState } from 'react'
import useSession from './useSession.js'

/**
 * Signing out from a public page. state is 'idle', 'busy' or 'failed'. signOut() ignores clicks
 * while busy, and calls onDone after the session has ended (to move focus, say).
 */
export default function useSignOut(onDone) {
  const session = useSession()
  const [state, setState] = useState('idle')

  async function signOut() {
    if (state === 'busy') return
    setState('busy')
    try {
      await session.signOut()
      setState('idle')
      onDone?.()
    } catch {
      setState('failed')
    }
  }

  return { state, signOut }
}
