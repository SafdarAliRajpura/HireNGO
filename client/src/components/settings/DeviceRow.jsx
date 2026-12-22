import { LogOut, Monitor, Smartphone, Tablet } from 'lucide-react'
import { settings } from '../../data/settings.js'
import { formatDate } from '../../lib/jobFormat.js'
import { deviceKind, deviceName } from '../../lib/settings.js'
import Button from '../forms/Button.jsx'

const copy = settings.devices
const ICONS = { phone: Smartphone, tablet: Tablet, computer: Monitor }

/**
 * One device the account is signed in on: what it is, when it signed in and was last used,
 * and a Sign out button, except on this device (which signs out from the account menu).
 */
export default function DeviceRow({ session, busy, onSignOut }) {
  const Icon = ICONS[deviceKind(session)]
  const name = deviceName(session)
  const signedIn = formatDate(session.signedInAt)
  const lastActive = formatDate(session.lastActiveAt)
  const when = lastActive === signedIn ? copy.signedIn(signedIn) : `${copy.signedIn(signedIn)} · ${copy.lastActive(lastActive)}`

  return (
    <li className="flex items-start gap-4 py-5 first:pt-0 last:pb-0">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-bg text-fg-muted">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-fg">
            <span className="break-words">{name}</span>
            {session.current && (
              <span className="rounded-full border border-leaf/40 bg-leaf/10 px-2 py-0.5 text-xs text-leaf">{copy.thisDevice}</span>
            )}
          </p>
          <p className="mt-0.5 text-sm text-fg-muted">{when}</p>
        </div>
        {!session.current && (
          <Button
            variant="quiet"
            icon={LogOut}
            loading={busy}
            loadingLabel={copy.signingOut}
            onClick={onSignOut}
            aria-label={busy ? undefined : copy.signOutLabel(name)}
            className="-ml-6 text-sm sm:ml-0"
          >
            {copy.signOut}
          </Button>
        )}
      </div>
    </li>
  )
}
