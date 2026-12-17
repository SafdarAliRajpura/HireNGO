import { motion } from 'motion/react'
import { Link } from 'react-router'
import Knot from '../../components/thread/Knot.jsx'
import StitchBorder from '../../components/thread/StitchBorder.jsx'
import WovenPattern from '../../components/thread/WovenPattern.jsx'
import { appIconMap } from '../../data/appIconMap.js'
import { appShell } from '../../data/appAreas.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { firstName, itemHref } from '../../lib/appAreas.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import useSession from '../../session/useSession.js'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

/**
 * A signed-in page that is still to be built: its title, what it will hold and the phase that
 * brings it. The area's home greets the person and links to every other page of the area.
 */
export default function AreaPage({ area, item }) {
  const { user } = useSession()
  const isHome = item.path === ''
  const name = firstName(user.name)
  const others = area.nav.filter((other) => other !== item && !other.to)
  usePageMeta({ title: item.label })

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {area.navLabel}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {isHome && name ? (
          <>
            {appShell.page.greeting} <em>{name}</em>
          </>
        ) : (
          item.label
        )}
      </motion.h1>

      <motion.section
        variants={fadeUp}
        aria-label={`${appShell.page.soonLabel} ${item.soon.phase}`}
        className="relative mt-8 overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
      >
        <WovenPattern color="var(--accent)" weftColor="var(--fg)" density={0.8} opacity={0.035} />
        <div className="relative">
          <p className={`flex items-center gap-2.5 ${EYEBROW}`}>
            <Knot size="sm" />
            {appShell.page.soonLabel} {item.soon.phase}
          </p>
          <p className="mt-4 max-w-2xl text-lg text-fg">{item.soon.body}</p>
          <p className="mt-2 max-w-2xl text-sm text-fg-muted">{appShell.page.soonNote}</p>
        </div>
      </motion.section>

      {isHome && (
        <motion.ul variants={fadeUp} className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {others.map((other) => {
            const Icon = appIconMap[other.icon]
            return (
              <li key={other.id}>
                <Link
                  to={itemHref(area, other)}
                  className="group relative flex h-full flex-col rounded-3xl border border-border bg-surface p-5 shadow-soft transition-[translate,box-shadow] duration-200 ease-thread hover:-translate-y-1 hover:shadow-lift focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <StitchBorder
                    inset={6}
                    radius={24}
                    className="text-accent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
                  />
                  <span className="flex items-center gap-3">
                    <span className="inline-flex size-10 items-center justify-center rounded-full bg-bg text-accent-ink">
                      {Icon && <Icon className="size-5" />}
                    </span>
                    <span className="font-semibold">{other.label}</span>
                  </span>
                  <span className="mt-3 text-sm text-fg-muted">{other.soon.phase}</span>
                </Link>
              </li>
            )
          })}
        </motion.ul>
      )}
    </motion.div>
  )
}
