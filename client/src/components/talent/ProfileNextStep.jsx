import { ArrowRight, CircleCheck } from 'lucide-react'
import { talentHome } from '../../data/talentHome.js'
import { itemPath, nextStep, onboardingStepPath } from '../../lib/talentHome.js'
import ButtonLink from '../ui/ButtonLink.jsx'

const copy = talentHome.profile
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

/**
 * The profile card's next step: finishing onboarding, the first item still missing (with a link
 * to where it is set), or a note that everything is in.
 */
export default function ProfileNextStep({ area, profile }) {
  const next = nextStep(profile)

  if (next.kind === 'done') {
    return (
      <div className="flex items-start gap-3">
        <CircleCheck className="mt-1 size-5 shrink-0 text-leaf" />
        <div>
          <p className="text-lg font-semibold text-fg">{copy.done.title}</p>
          <p className="mt-1 text-sm text-fg-muted">{copy.done.hint}</p>
        </div>
      </div>
    )
  }

  const setUp = next.kind === 'setUp'
  const item = setUp ? copy.setUp : copy.items[next.item]
  const to = setUp ? onboardingStepPath() : itemPath(area, next.item)

  return (
    <div>
      {!setUp && <p className={EYEBROW}>{copy.next}</p>}
      <p className={`text-lg font-semibold text-fg ${setUp ? '' : 'mt-2'}`}>{setUp ? item.title : item.label}</p>
      <p className="mt-1 text-sm text-fg-muted">{item.hint}</p>
      {item.page && <p className="mt-1 text-sm text-fg-muted">{copy.soon}</p>}
      <ButtonLink to={to} variant={setUp ? 'primary' : 'secondary'} className="mt-5 text-sm">
        {item.action}
        <ArrowRight className="size-4" />
      </ButtonLink>
    </div>
  )
}
