import { ArrowLeft } from 'lucide-react'
import { onboarding } from '../../data/onboarding.js'
import Button from '../forms/Button.jsx'
import StitchLine from '../thread/StitchLine.jsx'

const { actions } = onboarding

/**
 * The buttons under each onboarding step: Back (from the second step), Skip for now, and
 * Continue (Finish on the last step), which submits the step's form.
 * busy: 'next' or 'skip' while that choice is saving, so its button shows a spinner.
 * On phones the buttons stack with Continue on top.
 */
export default function StepActions({ last, busy, onBack, onSkip }) {
  return (
    <div className="mt-10">
      <StitchLine className="text-border" />
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
        {onBack && (
          <Button variant="quiet" icon={ArrowLeft} onClick={onBack} className="w-full sm:w-auto">
            {actions.back}
          </Button>
        )}
        <div className="flex flex-col-reverse gap-3 sm:ml-auto sm:flex-row sm:items-center">
          <Button
            variant="quiet"
            loading={busy === 'skip'}
            loadingLabel={actions.saving}
            onClick={onSkip}
            className="w-full sm:w-auto"
          >
            {actions.skip}
          </Button>
          <Button type="submit" loading={busy === 'next'} loadingLabel={actions.saving} className="w-full sm:w-auto">
            {last ? actions.finish : actions.next}
          </Button>
        </div>
      </div>
    </div>
  )
}
