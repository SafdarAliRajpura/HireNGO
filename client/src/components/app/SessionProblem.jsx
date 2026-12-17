import { useState } from 'react'
import { appShell } from '../../data/appAreas.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import useSession from '../../session/useSession.js'
import Logo from '../brand/Logo.jsx'
import JobsMessage from '../jobs/JobsMessage.jsx'

/**
 * Shown instead of a signed-in area when the account cannot be used:
 * kind 'error' (it could not be loaded; offers a retry) or 'suspended' (offers sign-out).
 * Either way the session changes and RequireAccount takes it from there.
 */
export default function SessionProblem({ kind }) {
  const { refresh, signOut } = useSession()
  const [busy, setBusy] = useState(false)
  const copy = appShell.problems[kind]
  usePageMeta({ title: `${copy.heading.lead} ${copy.heading.emphasis}` })

  async function handleAction() {
    if (busy) return
    setBusy(true)
    try {
      await (kind === 'suspended' ? signOut() : refresh())
    } catch {
      // Signing out failed; the message stays up and the person can try again.
    } finally {
      setBusy(false)
    }
  }

  return (
    <main id="main" tabIndex={-1} className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8 focus:outline-none sm:px-6">
      <Logo />
      <div className="flex flex-1 items-center justify-center">
        <JobsMessage
          as="h1"
          role="alert"
          heading={copy.heading}
          body={copy.body}
          action={{ label: copy.action, onClick: handleAction }}
        />
      </div>
    </main>
  )
}
