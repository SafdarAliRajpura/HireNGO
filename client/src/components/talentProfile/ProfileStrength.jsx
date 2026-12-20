import { ArrowRight, CircleCheck } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { talentHome } from '../../data/talentHome.js'
import { talentProfile } from '../../data/talentProfile.js'
import { fadeUp } from '../../lib/motion.js'
import { checklistSummary } from '../../lib/talentHome.js'
import { ITEM_SECTIONS } from '../../lib/talentProfileEditor.js'
import Button from '../forms/Button.jsx'
import ProfileLoom from '../talent/ProfileLoom.jsx'

const copy = talentProfile.strength
const items = talentHome.profile.items
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

/**
 * How complete the profile is, as a number and a loom, and the next thing to add with a button
 * that opens the section that sets it (onOpen(sectionId)). The loom is decorative; a hidden
 * line says the same in words.
 */
export default function ProfileStrength({ profile, onOpen }) {
  const headingId = useId()
  const summary = checklistSummary(profile.checklist)
  const next = profile.checklist.find((entry) => !entry.done && items[entry.item] && ITEM_SECTIONS[entry.item])

  return (
    <motion.section
      variants={fadeUp}
      aria-labelledby={headingId}
      className="mt-6 grid gap-5 rounded-3xl border border-border bg-surface p-5 shadow-soft sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-10"
    >
      <div>
        <h2 id={headingId} className={`font-sans ${EYEBROW}`}>
          {copy.label}
        </h2>
        <p className="mt-2 flex items-baseline gap-2 text-fg">
          <span className="type-display text-4xl leading-none font-medium tabular-nums">{profile.completeness}%</span>
          <span className="text-sm font-semibold text-fg-muted">{copy.complete}</span>
        </p>
        <div className="mt-4">
          <ProfileLoom key={profile.completeness} checklist={profile.checklist} />
        </div>
        <p className="sr-only">{talentHome.profile.summary(summary.done, summary.missing)}</p>
      </div>
      {next ? (
        <div className="border-t border-border pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-10">
          <p className={EYEBROW}>{copy.next}</p>
          <p className="mt-1.5 font-semibold text-fg">{items[next.item].label}</p>
          <p className="mt-0.5 text-sm text-fg-muted">{items[next.item].hint}</p>
          <Button variant="secondary" onClick={() => onOpen(ITEM_SECTIONS[next.item])} className="mt-4 text-sm">
            {items[next.item].action}
            <ArrowRight className="size-4" />
          </Button>
        </div>
      ) : (
        <p className="flex items-start gap-3 border-t border-border pt-5 text-sm text-fg md:border-t-0 md:border-l md:pt-0 md:pl-10">
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-leaf" />
          {copy.done}
        </p>
      )}
    </motion.section>
  )
}
