import { ShieldCheck } from 'lucide-react'
import { ngoProfile } from '../../data/ngos.js'
import { badgeNames } from '../../data/verificationDecisions.js'

const copy = ngoProfile.checks

/**
 * What HireNGO checked: every listed NGO is verified, and each badge it holds is named with what
 * it means for someone thinking of working with or giving to it.
 */
export default function NgoChecks({ badges, headingId }) {
  return (
    <section aria-labelledby={headingId} className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
      <h2 id={headingId} className="flex items-center gap-2 font-sans text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
        <ShieldCheck className="size-4 shrink-0 text-leaf" />
        {copy.heading}
      </h2>
      <p className="mt-4 text-sm text-fg-muted">{copy.body}</p>

      {badges.length > 0 && (
        <dl className="mt-5 space-y-4">
          {badges.map((badge) => (
            <div key={badge} className="flex items-start gap-3">
              <dt className="shrink-0">
                <span className="inline-flex min-w-14 justify-center rounded-full border border-leaf/40 bg-leaf/10 px-2.5 py-1 text-xs font-bold text-leaf">
                  {badgeNames[badge]}
                </span>
              </dt>
              <dd className="pt-0.5 text-sm leading-snug text-fg">{copy.badges[badge]}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
