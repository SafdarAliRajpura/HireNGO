import { ArrowRight, MapPin, PenLine, RotateCcw } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { ngoHome } from '../../data/ngoHome.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import { NGO_ONBOARDING_PATH } from '../../lib/account.js'
import { fadeUp } from '../../lib/motion.js'
import { MY_ORGANIZATION_API, ORG_ADMIN_ROLES } from '../../lib/ngoOrganization.js'
import { ORG_PROFILE_PATH } from '../../lib/orgProfile.js'
import CauseTag from '../jobs/CauseTag.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'
import ButtonLink from '../ui/ButtonLink.jsx'
import OrganizationVerification from './OrganizationVerification.jsx'
import OrgLogo from './OrgLogo.jsx'

const copy = ngoHome.organization
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const BAR = 'block rounded-full bg-fg/10'
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * The organization card on the NGO home: its logo, name, place and causes, and where its
 * verification stands. Before onboarding has made the organization, it links there instead.
 * While it loads it keeps its shape; a failed load offers a retry in place.
 */
export default function OrganizationCard() {
  const { status, data, retry } = useAccountApi(MY_ORGANIZATION_API)
  const headingId = useId()
  const org = status === 'success' ? data.organization : null
  const canEdit = status === 'success' && ORG_ADMIN_ROLES.includes(data.role)

  return (
    <motion.section
      variants={fadeUp}
      aria-labelledby={headingId}
      aria-busy={status === 'loading'}
      className="relative mt-8 overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
    >
      <WovenPattern color="var(--accent)" weftColor="var(--fg)" density={0.8} opacity={0.035} />
      <div className="relative">
        <h2 id={headingId} className={`font-sans ${EYEBROW}`}>
          {copy.label}
        </h2>

        {status === 'loading' && (
          <>
            <p className="sr-only">{copy.loading}</p>
            <div aria-hidden="true" className="mt-5 flex gap-4 motion-safe:animate-pulse">
              <span className="size-16 shrink-0 rounded-2xl bg-fg/10" />
              <span className="flex-1">
                <span className={`${BAR} h-7 w-2/3 max-w-72`} />
                <span className={`${BAR} mt-3 h-4 w-1/2 max-w-56`} />
                <span className={`${BAR} mt-4 h-6 w-40`} />
              </span>
            </div>
          </>
        )}

        {status === 'error' && (
          <div role="alert" className="mt-3">
            <p className="text-fg">{copy.error.text}</p>
            <button
              type="button"
              onClick={retry}
              className={`-ml-3 mt-3 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent/10 motion-reduce:transition-none ${FOCUS_RING}`}
            >
              <RotateCcw className="size-4" />
              {copy.error.action}
            </button>
          </div>
        )}

        {status === 'success' && !org && (
          <div className="mt-3 max-w-xl">
            <p className="text-lg font-semibold text-fg">{copy.none.title}</p>
            <p className="mt-1 text-sm text-fg-muted">{copy.none.hint}</p>
            <ButtonLink to={NGO_ONBOARDING_PATH} className="mt-5 text-sm">
              {copy.none.action}
              <ArrowRight className="size-4" />
            </ButtonLink>
          </div>
        )}

        {org && (
          <div className="mt-5 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
            <div className="flex min-w-0 items-start gap-4">
              <OrgLogo org={org} />
              <div className="min-w-0">
                <p className="type-display text-2xl leading-tight font-medium break-words text-fg">{org.name}</p>
                <p className="mt-1 text-sm text-fg-muted">{copy.legalTypes[org.legalType]}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-fg-muted">
                  <MapPin className="size-4 shrink-0" />
                  {org.city}, {org.state}
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {org.causes.map((cause) => (
                    <li key={cause}>
                      <CauseTag category={cause} />
                    </li>
                  ))}
                </ul>
                {canEdit && (
                  <ThreadLink
                    to={ORG_PROFILE_PATH}
                    className={`-ml-3 mt-4 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent/10 motion-reduce:transition-none ${FOCUS_RING}`}
                  >
                    <PenLine className="size-4" />
                    {copy.edit}
                  </ThreadLink>
                )}
              </div>
            </div>
            <div className="border-t border-border pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-12">
              <OrganizationVerification verification={org.verification} canEdit={canEdit} />
            </div>
          </div>
        )}
      </div>
    </motion.section>
  )
}
