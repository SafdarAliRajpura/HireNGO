import { LayoutDashboard, LoaderCircle, LogOut } from 'lucide-react'
import { areaRoots } from '../../data/areaRoots.js'
import { navbar } from '../../data/navbar.js'
import useSignOut from '../../session/useSignOut.js'
import Avatar from '../app/Avatar.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

const ROW = `flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-fg transition-colors duration-150 hover:bg-bg motion-reduce:transition-none ${FOCUS_RING}`

/**
 * The navbar account panel for someone signed in: who they are, a link to their workroom and
 * Sign out. onSignedOut runs once the session has ended.
 */
export default function NavAccountMember({ user, onSignedOut }) {
  const copy = navbar.account
  const { state, signOut } = useSignOut(onSignedOut)
  const workroom = areaRoots[user.accountType]
  const busy = state === 'busy'

  return (
    <>
      <div className="flex items-center gap-3 px-3 py-2">
        <Avatar user={user} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{user.name}</p>
          <p className="truncate text-sm text-fg-muted">{user.email}</p>
        </div>
      </div>
      {copy.types[user.accountType] && (
        <p className="px-3 pb-2 text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
          {copy.types[user.accountType]}
        </p>
      )}
      <ul className="flex flex-col gap-0.5 border-t border-border pt-2">
        {workroom && (
          <li>
            <ThreadLink to={workroom} className={ROW}>
              <LayoutDashboard className="size-4 shrink-0 text-fg-muted" />
              {copy.workroom}
            </ThreadLink>
          </li>
        )}
        <li>
          <button
            type="button"
            onClick={signOut}
            aria-disabled={busy || undefined}
            className={`${ROW} aria-disabled:cursor-wait`}
          >
            {busy ? (
              <LoaderCircle className="size-4 shrink-0 text-fg-muted motion-safe:animate-spin" />
            ) : (
              <LogOut className="size-4 shrink-0 text-fg-muted" />
            )}
            {busy ? copy.signingOut : copy.signOut}
          </button>
        </li>
      </ul>
      <p aria-live="polite" className="px-3 text-sm text-madder">
        {state === 'failed' ? copy.signOutFailed : ''}
      </p>
    </>
  )
}
