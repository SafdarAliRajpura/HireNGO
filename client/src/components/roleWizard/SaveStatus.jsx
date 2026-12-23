import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'
import { roleWizard } from '../../data/roleWizard.js'
import { formatSavedTime, saveProblem } from '../../lib/roleWizard.js'

const copy = roleWizard.save

/**
 * One line on whether the role is saved. A draft says when it last saved, that it is saving, or
 * why it did not; a failure is read out. A published role saves only on "Save changes", so it
 * says so, and that there are changes waiting once there are.
 */
export default function SaveStatus({ state, published, dirty }) {
  if (published) {
    return <p className={`text-sm ${dirty ? 'font-semibold text-fg' : 'text-fg-muted'}`}>{dirty ? copy.unsaved : copy.published}</p>
  }
  switch (state.status) {
    case 'saving':
      return (
        <p className="inline-flex items-center gap-2 text-sm text-fg-muted">
          <LoaderCircle aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-spin" />
          {copy.saving}
        </p>
      )
    case 'saved':
      return (
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-leaf">
          <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
          {copy.saved(formatSavedTime(state.at))}
        </p>
      )
    case 'failed':
      return (
        <p role="alert" className="inline-flex items-start gap-2 text-sm font-semibold text-madder">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {copy.failed(saveProblem(state.error))}
        </p>
      )
    default:
      return <p className="text-sm text-fg-muted">{copy[state.status] ?? copy.new}</p>
  }
}
