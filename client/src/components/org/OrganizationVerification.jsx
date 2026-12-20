import { ArrowRight, BadgeCheck, CircleAlert, Clock, ShieldQuestion } from 'lucide-react'
import { ngoHome } from '../../data/ngoHome.js'
import { decisionReasons } from '../../data/verificationDecisions.js'
import { ORG_VERIFICATION_PATH } from '../../lib/ngoOrganization.js'
import ButtonLink from '../ui/ButtonLink.jsx'

const copy = ngoHome.organization.verification
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

const LOOKS = {
  unsubmitted: { Icon: ShieldQuestion, icon: 'text-fg-muted', primary: true },
  pending: { Icon: Clock, icon: 'text-accent-ink', primary: false },
  verified: { Icon: BadgeCheck, icon: 'text-leaf', primary: false },
  rejected: { Icon: CircleAlert, icon: 'text-madder', primary: true },
}

/**
 * Where the organization's verification stands on the NGO home, with the reviewer's reason after
 * a rejection and a link to /org/verification, which sends or shows the details. Only owners
 * and admins (canEdit) get the link.
 */
export default function OrganizationVerification({ verification, canEdit }) {
  const look = LOOKS[verification.status] ?? LOOKS.unsubmitted
  const text = copy[verification.status] ?? copy.unsubmitted
  const { Icon } = look

  return (
    <div>
      <p className={EYEBROW}>{copy.label}</p>
      <p className="mt-2 flex items-center gap-2 text-lg font-semibold text-fg">
        <Icon className={`size-5 shrink-0 ${look.icon}`} />
        {text.title}
      </p>
      <p className="mt-1 text-sm text-fg-muted">{text.hint}</p>
      {verification.status === 'rejected' && verification.reasonCode && (
        <p className="mt-3 text-sm font-semibold text-fg">{decisionReasons[verification.reasonCode]}</p>
      )}
      {verification.status === 'rejected' && verification.reason && (
        <blockquote className="mt-2 border-l-2 border-madder/60 pl-3 text-sm whitespace-pre-line text-fg">
          {verification.reason}
        </blockquote>
      )}
      {canEdit && text.action && (
        <ButtonLink to={ORG_VERIFICATION_PATH} variant={look.primary ? 'primary' : 'secondary'} className="mt-5 text-sm">
          {text.action}
          <ArrowRight className="size-4" />
        </ButtonLink>
      )}
    </div>
  )
}
