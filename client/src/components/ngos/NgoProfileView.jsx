import { BadgeCheck } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { ngoHome } from '../../data/ngoHome.js'
import { ngoProfile } from '../../data/ngos.js'
import useLoaderDone from '../../hooks/useLoaderDone.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import { ngoFacts } from '../../lib/ngoDirectory.js'
import CauseTag from '../jobs/CauseTag.jsx'
import DetailSection from '../jobs/DetailSection.jsx'
import OrgLogo from '../org/OrgLogo.jsx'
import ImpactFigures from '../orgProfile/ImpactFigures.jsx'
import OrgOnlineLinks from '../orgProfile/OrgOnlineLinks.jsx'
import SdgSection from '../sdg/SdgSection.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'
import NgoChecks from './NgoChecks.jsx'
import NgoRoles from './NgoRoles.jsx'

const copy = ngoProfile
const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const PANEL = 'rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8'
const PANEL_HEADING = 'font-sans text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

/**
 * An NGO's public page body: a woven header with its logo, name and mission, then what it does,
 * its impact and causes, what HireNGO checked, where to find it online, and its open roles.
 * NgoProfile keys it by slug, so its entrance plays again when another NGO opens.
 */
export default function NgoProfileView({ ngo, roles, backLink }) {
  const loaderDone = useLoaderDone()
  const headingId = useId()
  const impactId = useId()
  const causesId = useId()
  const checksId = useId()
  const onlineId = useId()
  const facts = ngoFacts(ngo, { legalTypes: ngoHome.organization.legalTypes, since: copy.since })
  const hasLinks = Boolean(ngo.website) || Object.values(ngo.social ?? {}).some(Boolean)

  return (
    <>
      <article aria-labelledby={headingId} className={`${WRAPPER} pt-10 pb-20 md:pt-14 md:pb-28`}>
        {backLink}

        <motion.header
          variants={stagger}
          initial="hidden"
          animate={loaderDone ? 'visible' : 'hidden'}
          className="mt-8 overflow-hidden rounded-3xl border border-border bg-surface shadow-soft"
        >
          <div aria-hidden="true" className="relative h-24 bg-indigo sm:h-32">
            <WovenPattern color="var(--accent)" weftColor="#efe8d8" density={0.9} opacity={0.16} />
          </div>
          <div className="px-6 pb-8 sm:px-10 sm:pb-10">
            <motion.div variants={fadeUp}>
              <OrgLogo org={ngo} className="relative -mt-10 size-20 shadow-soft sm:-mt-12 sm:size-24" />
            </motion.div>
            <motion.h1
              variants={fadeUp}
              id={headingId}
              className="mt-5 text-[clamp(2.25rem,5vw,4rem)] leading-[1.08] text-balance break-words"
            >
              {ngo.name}
            </motion.h1>
            <motion.div variants={fadeUp} className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-leaf">
                <BadgeCheck className="size-4 shrink-0" />
                {copy.verified}
              </p>
              <p className="text-sm text-fg-muted">{facts}</p>
            </motion.div>
            {ngo.mission && (
              <motion.p
                variants={fadeUp}
                className="type-display mt-6 max-w-3xl text-xl leading-snug text-fg italic sm:text-2xl"
              >
                “{ngo.mission}”
              </motion.p>
            )}
          </div>
        </motion.header>

        {/* Phones read the story, then the checks. From lg the panels sit in a side column. */}
        <div className="mt-10 grid gap-8 md:mt-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-x-16">
          <div className="max-w-3xl space-y-12">
            <DetailSection title={copy.sections.about} paragraphs={ngo.description.split(/\n+/).filter(Boolean)} />

            {ngo.impact.length > 0 && (
              <motion.section variants={fadeUp} {...reveal} aria-labelledby={impactId}>
                <h2 id={impactId} className="text-2xl sm:text-3xl">
                  {copy.sections.impact}
                </h2>
                <ImpactFigures figures={ngo.impact} className="mt-6 sm:grid-cols-3" />
              </motion.section>
            )}

            <motion.section variants={fadeUp} {...reveal} aria-labelledby={causesId}>
              <h2 id={causesId} className="text-2xl sm:text-3xl">
                {copy.sections.causes}
              </h2>
              <ul className="mt-5 flex flex-wrap gap-2">
                {ngo.causes.map((cause) => (
                  <li key={cause}>
                    <CauseTag category={cause} />
                  </li>
                ))}
              </ul>
              {ngo.statesServed.length > 0 && (
                <p className="mt-5 text-fg">
                  <span className="font-semibold">{copy.sections.worksIn}:</span> {ngo.statesServed.join(', ')}
                </p>
              )}
            </motion.section>

            <SdgSection title={copy.sections.sdgs} ids={ngo.sdgs} note={copy.sections.sdgsNote} />
          </div>

          <div className="space-y-8 lg:self-start">
            <NgoChecks badges={ngo.badges} headingId={checksId} />
            {hasLinks && (
              <section aria-labelledby={onlineId} className={PANEL}>
                <h2 id={onlineId} className={PANEL_HEADING}>
                  {copy.sections.online}
                </h2>
                <OrgOnlineLinks org={ngo} className="mt-5" />
              </section>
            )}
          </div>
        </div>
      </article>

      <NgoRoles name={ngo.name} roles={roles} />
    </>
  )
}
