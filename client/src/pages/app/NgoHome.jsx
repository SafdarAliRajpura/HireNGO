import { CircleCheck } from 'lucide-react'
import { motion } from 'motion/react'
import { useLocation } from 'react-router'
import OrganizationCard from '../../components/org/OrganizationCard.jsx'
import Knot from '../../components/thread/Knot.jsx'
import { appShell } from '../../data/appAreas.js'
import { ngoHome } from '../../data/ngoHome.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { firstName } from '../../lib/appAreas.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import useSession from '../../session/useSession.js'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

/**
 * The NGO home at /org (docs/MVP_SPEC.md, 7.4): a greeting and the organization card with its
 * verification status. Open roles and new applicants join it with Phase 2, which the note says.
 * Straight after the owner closes the organization, a line says so.
 */
export default function NgoHome({ area, item }) {
  const { user } = useSession()
  const { state } = useLocation()
  const closed = typeof state?.closedOrganization === 'string' ? state.closedOrganization : null
  const name = firstName(user.name)
  usePageMeta({ title: item.label })

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {area.navLabel}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {name ? (
          <>
            {appShell.page.greeting} <em>{name}</em>
          </>
        ) : (
          item.label
        )}
      </motion.h1>
      {closed && (
        <motion.p variants={fadeUp} role="status" className="mt-4 flex max-w-2xl items-start gap-2 font-semibold text-leaf">
          <CircleCheck aria-hidden="true" className="mt-1 size-4 shrink-0" />
          {ngoHome.closed(closed)}
        </motion.p>
      )}
      <OrganizationCard />
      <motion.p variants={fadeUp} className="mt-8 flex max-w-2xl items-start gap-2.5 text-sm text-fg-muted">
        <Knot size="sm" className="mt-1.5" />
        <span>
          <span className="font-semibold text-fg">
            {appShell.page.soonLabel} {item.soon.phase}:
          </span>{' '}
          {item.soon.body}
        </span>
      </motion.p>
    </motion.div>
  )
}
