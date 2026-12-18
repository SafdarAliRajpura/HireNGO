import { motion } from 'motion/react'
import ProfileCard from '../../components/talent/ProfileCard.jsx'
import RolesForYou from '../../components/talent/RolesForYou.jsx'
import { appShell } from '../../data/appAreas.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { firstName } from '../../lib/appAreas.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import useSession from '../../session/useSession.js'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

/**
 * The talent home at /app (docs/MVP_SPEC.md, 7.3): a greeting, the profile card with its
 * completeness and next step, and "Roles for you". Each part loads on its own, so one that
 * fails leaves the other working.
 */
export default function TalentHome({ area, item }) {
  const { user } = useSession()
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
      <ProfileCard area={area} />
      <RolesForYou />
    </motion.div>
  )
}
