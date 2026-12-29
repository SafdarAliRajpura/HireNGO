import { CircleAlert, Clock } from 'lucide-react'
import { savedRoles } from '../../data/savedRoles.js'
import { formatDate, rolePath } from '../../lib/jobFormat.js'
import { savedStateNote } from '../../lib/savedRoles.js'
import useSavedRoles from '../../saved/useSavedRoles.js'
import ThreadLink from '../transitions/ThreadLink.jsx'

const copy = savedRoles.page
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * A saved role that is no longer open, in the list under the open ones (docs/MVP_SPEC.md, 6.2):
 * its title, linked while it still has a page (a closed role does; a paused one or one in review
 * does not), the NGO, when it closed or why it has no page, and a button to remove it.
 */
export default function SavedRoleRow({ item }) {
  const saved = useSavedRoles()
  const closed = item.state === 'closed'
  const Icon = closed ? Clock : CircleAlert

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h3 className="font-sans text-base font-semibold text-balance text-fg">
          {closed ? (
            <ThreadLink
              to={rolePath(item)}
              className={`rounded-sm underline-offset-4 hover:text-accent-ink hover:underline ${FOCUS_RING}`}
            >
              {item.title}
            </ThreadLink>
          ) : (
            item.title
          )}
        </h3>
        {item.organization?.name && <p className="mt-0.5 text-sm text-fg-muted">{item.organization.name}</p>}
        <p className="mt-2 flex items-start gap-2 text-sm text-fg-muted">
          <Icon className="mt-0.5 size-4 shrink-0" />
          <span>
            {savedStateNote(item)} · {copy.savedOn(formatDate(item.savedAt))}
          </span>
        </p>
      </div>
      <button
        type="button"
        onClick={() => saved.toggle(item)}
        aria-label={copy.removeLabel(item.title)}
        aria-busy={saved.isBusy(item._id) || undefined}
        className={`inline-flex shrink-0 items-center justify-center self-start rounded-full border border-border px-4 py-2 text-sm font-semibold text-fg transition-colors hover:border-madder hover:text-madder motion-reduce:transition-none sm:self-center ${FOCUS_RING}`}
      >
        {copy.remove}
      </button>
    </article>
  )
}
