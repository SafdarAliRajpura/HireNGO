import { RotateCcw } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { talentHome } from '../../data/talentHome.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import { fadeUp } from '../../lib/motion.js'
import { checklistSummary } from '../../lib/talentHome.js'
import { PROFILE_API } from '../../lib/talentProfile.js'
import WovenPattern from '../thread/WovenPattern.jsx'
import ProfileLoom from './ProfileLoom.jsx'
import ProfileNextStep from './ProfileNextStep.jsx'

const copy = talentHome.profile
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const BAR = 'block rounded-full bg-fg/10'
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * The profile card on the talent home: how complete the profile is, drawn as a loom, and the
 * next thing to add (docs/MVP_SPEC.md, A3). While it loads it keeps its shape; a failed load
 * offers a retry in place, so the rest of the home still works.
 */
export default function ProfileCard({ area }) {
  const { status, data, retry } = useAccountApi(PROFILE_API)
  const headingId = useId()
  const profile = status === 'success' ? data.profile : null
  const summary = profile ? checklistSummary(profile.checklist) : null

  return (
    <motion.section
      variants={fadeUp}
      aria-labelledby={headingId}
      aria-busy={status === 'loading'}
      className="relative mt-8 overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
    >
      <WovenPattern color="var(--accent)" weftColor="var(--fg)" density={0.8} opacity={0.035} />
      <div className="relative grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
        <div>
          <h2 id={headingId} className={`font-sans ${EYEBROW}`}>
            {copy.label}
          </h2>

          {profile && (
            <>
              <p className="mt-3 flex items-baseline gap-2 text-fg">
                <span className="type-display text-5xl leading-none font-medium tabular-nums">
                  {profile.completeness}%
                </span>
                <span className="text-sm font-semibold text-fg-muted">{copy.complete}</span>
              </p>
              <div className="mt-6">
                <ProfileLoom checklist={profile.checklist} />
              </div>
              <p className="sr-only">{copy.summary(summary.done, summary.missing)}</p>
            </>
          )}

          {status === 'loading' && (
            <div aria-hidden="true" className="motion-safe:animate-pulse">
              <span className={`${BAR} mt-3 h-12 w-36`} />
              <span className={`${BAR} mt-6 h-2.5 w-full`} />
            </div>
          )}

          {status === 'error' && (
            <div role="alert" className="mt-3">
              <p className="text-fg">{copy.error.text}</p>
              <button
                type="button"
                onClick={retry}
                className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent/10 motion-reduce:transition-none ${FOCUS_RING} -ml-3`}
              >
                <RotateCcw className="size-4" />
                {copy.error.action}
              </button>
            </div>
          )}
          {status === 'loading' && <p className="sr-only">{copy.loading}</p>}
        </div>

        {profile && (
          <div className="border-t border-border pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-12">
            <ProfileNextStep area={area} profile={profile} />
          </div>
        )}
        {status === 'loading' && (
          <div aria-hidden="true" className="hidden motion-safe:animate-pulse md:block md:border-l md:border-border md:pl-12">
            <span className={`${BAR} h-3 w-24`} />
            <span className={`${BAR} mt-3 h-6 w-1/2`} />
            <span className={`${BAR} mt-3 h-4 w-4/5`} />
            <span className={`${BAR} mt-6 h-11 w-44`} />
          </div>
        )}
      </div>
    </motion.section>
  )
}
