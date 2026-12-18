import { BadgeCheck, CircleAlert, Clock } from 'lucide-react'

// How each review state looks: an icon and a tint that match its meaning.
const LOOKS = {
  pending: { Icon: Clock, box: 'border-accent/60 bg-accent/10', icon: 'text-accent-ink' },
  verified: { Icon: BadgeCheck, box: 'border-leaf/40 bg-leaf/10', icon: 'text-leaf' },
  rejected: { Icon: CircleAlert, box: 'border-madder/40 bg-madder/10', icon: 'text-madder' },
}

/**
 * Where the review stands: pending, verified or rejected (with what the reviewer said).
 * Renders nothing before the details are first submitted.
 */
export default function VerificationStatus({ copy, verification }) {
  const look = LOOKS[verification.status]
  if (!look) return null
  const text = copy[verification.status]
  const { Icon } = look

  return (
    <div className={`flex items-start gap-3 rounded-2xl border p-4 sm:p-5 ${look.box}`}>
      <Icon className={`mt-0.5 size-5 shrink-0 ${look.icon}`} />
      <div className="min-w-0">
        <h2 className="font-sans text-base font-semibold tracking-normal text-fg">{text.title}</h2>
        <p className="mt-1 text-sm text-fg-muted">{text.body}</p>
        {verification.status === 'rejected' && verification.reason && (
          <div className="mt-3">
            <p className="text-sm font-semibold text-fg">{text.reason}</p>
            <blockquote className="mt-1 border-l-2 border-madder/60 pl-3 text-sm whitespace-pre-line text-fg">
              {verification.reason}
            </blockquote>
          </div>
        )}
      </div>
    </div>
  )
}
