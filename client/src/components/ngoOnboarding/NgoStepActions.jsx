import { ArrowLeft } from 'lucide-react'
import { ngoOnboarding } from '../../data/ngoOnboarding.js'
import Button from '../forms/Button.jsx'
import StitchLine from '../thread/StitchLine.jsx'

/**
 * The buttons under each NGO onboarding step: Back (from the second step) on the left, and the
 * step's own buttons (children) on the right, the main one last. On phones they stack with the
 * main one on top.
 */
export default function NgoStepActions({ onBack, children }) {
  return (
    <div className="mt-10">
      <StitchLine className="text-border" />
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
        {onBack && (
          <Button variant="quiet" icon={ArrowLeft} onClick={onBack} className="w-full sm:w-auto">
            {ngoOnboarding.actions.back}
          </Button>
        )}
        <div className="flex flex-col-reverse gap-3 sm:ml-auto sm:flex-row sm:items-center">{children}</div>
      </div>
    </div>
  )
}
