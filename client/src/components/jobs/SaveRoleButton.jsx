import { Bookmark } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { savedRoles } from '../../data/savedRoles.js'
import { isOpen } from '../../lib/jobFormat.js'
import { loginPath } from '../../lib/nextPath.js'
import { saveMode } from '../../lib/savedRoles.js'
import useSavedRoles from '../../saved/useSavedRoles.js'
import useSession from '../../session/useSession.js'
import StitchBorder from '../thread/StitchBorder.jsx'

const copy = savedRoles.button
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * Saves a role for later, or unsaves it (docs/MVP_SPEC.md, A4 and T-12). A toggle button:
 * aria-pressed says whether the role is saved. Visitors are sent to log in first and come back
 * here; NGO and staff accounts see no button.
 * - variant 'icon': a round bookmark on role cards, named after the role. It sits above the
 *   card's stretched link.
 * - variant 'full': "Save role" on the role's page. Once a role has closed it shows only while
 *   the role is saved, to unsave it.
 */
export default function SaveRoleButton({ role, variant = 'icon', className = '' }) {
  const session = useSession()
  const saved = useSavedRoles()
  const navigate = useNavigate()
  const location = useLocation()
  const mode = saveMode(session)

  const isSaved = mode === 'talent' && saved.isSaved(role._id)
  if (mode === 'none' || (variant === 'full' && !isOpen(role) && !isSaved)) return null

  const waiting = mode === 'loading' || (mode === 'talent' && (saved.status === 'idle' || saved.status === 'loading'))
  const busy = mode === 'talent' && saved.isBusy(role._id)

  function onClick() {
    if (mode === 'guest') navigate(loginPath(location))
    else if (mode === 'talent' && saved.status === 'error') saved.load()
    else if (mode === 'talent') saved.toggle(role)
  }

  const shared = {
    type: 'button',
    onClick,
    'aria-pressed': mode === 'talent' ? isSaved : undefined,
    'aria-disabled': waiting || undefined,
    'aria-busy': busy || undefined,
  }

  if (variant === 'full') {
    return (
      <button
        {...shared}
        className={`group relative inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold transition-colors motion-reduce:transition-none ${
          isSaved ? 'bg-accent/15 text-accent-ink' : 'text-fg hover:text-accent-ink'
        } ${FOCUS_RING} ${className}`}
      >
        <StitchBorder
          className={`transition-colors group-hover:text-accent group-focus-visible:text-accent ${isSaved ? 'text-accent' : 'text-fg-muted'}`}
        />
        <Bookmark className="size-4" fill={isSaved ? 'currentColor' : 'none'} />
        {isSaved ? copy.saved : copy.save}
      </button>
    )
  }

  return (
    <button
      {...shared}
      aria-label={mode === 'guest' ? copy.guestLabel(role.title) : copy.label(role.title)}
      className={`relative z-10 -my-1.5 inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none ${
        isSaved
          ? 'border-accent bg-accent/15 text-accent-ink'
          : 'border-border bg-surface text-fg-muted hover:border-accent hover:text-accent-ink'
      } ${FOCUS_RING} ${className}`}
    >
      <Bookmark className="size-[1.125rem]" fill={isSaved ? 'currentColor' : 'none'} />
    </button>
  )
}
