import { ArrowRight, Pause, Play } from 'lucide-react'
import { motion } from 'motion/react'
import { partnerMarquee } from '../../data/partnerMarquee.js'
import { partners } from '../../data/partners.js'
import { stats } from '../../data/stats.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import StitchBorder from '../thread/StitchBorder.jsx'
import StitchLine from '../thread/StitchLine.jsx'
import ThreadLine from '../thread/ThreadLine.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'
import PartnerLogo from './PartnerLogo.jsx'

const { eyebrow, heading, subtext, pause, cta } = partnerMarquee
const ngoStat = stats.find((stat) => stat.id === heading.statId)
const EMPHASIS = `${ngoStat.value.toLocaleString('en-IN')}${ngoStat.suffix} ${heading.emphasisTrail}`

// Like warp and weft: the first six partners run left, the other six run right.
const ROWS = [
  { id: 'warp', partners: partners.slice(0, 6), animation: 'animate-marquee' },
  { id: 'weft', partners: partners.slice(6), animation: 'animate-marquee-reverse' },
]

// Each half of a track (the part that slides by -50% per loop) repeats its six logos this
// many times, so a half stays wider than the screen and the end of the track never shows.
const SETS_PER_HALF = 2
const DECORATIVE_SETS = SETS_PER_HALF * 2 - 1

// The loop pauses while the ribbon is hovered or holds focus, and while "Pause logos" is on.
const TRACK =
  'flex w-max group-hover/ribbon:[animation-play-state:paused] group-focus-within/ribbon:[animation-play-state:paused] group-has-checked/partners:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:flex-wrap motion-reduce:justify-center'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/** NGO partner logos on a woven ribbon: two rows sliding in opposite directions (pure CSS). */
export default function PartnerMarquee() {
  return (
    <section
      id="partners"
      aria-labelledby="partners-heading"
      className="group/partners overflow-x-clip py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div variants={stagger} {...reveal} className="mx-auto max-w-2xl text-center">
          <motion.p
            variants={fadeUp}
            className="text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase"
          >
            {eyebrow}
          </motion.p>
          <motion.h2
            variants={fadeUp}
            id="partners-heading"
            data-thread-anchor=""
            className="mt-4 text-balance"
          >
            {heading.lead} <em>{EMPHASIS}</em>
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-4 text-fg-muted">
            {subtext}
          </motion.p>
        </motion.div>
      </div>

      {/* The ribbon: full-bleed (a little wider than the screen, so the tilted corners never
          show), tilted from md, its ends fading out through a mask. With reduced motion the
          logos stand still, so the mask is dropped to keep the outer ones fully visible. */}
      <div className="group/ribbon relative -mx-8 mt-12 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)] motion-reduce:[mask-image:none] md:mt-16 md:-rotate-2">
        <div className="relative overflow-hidden border-y border-border bg-surface py-8 shadow-soft md:py-10">
          <WovenPattern color="var(--fg)" density={1.25} opacity={0.035} />
          <StitchLine className="absolute inset-x-0 top-2 text-accent/70" />
          <StitchLine className="absolute inset-x-0 bottom-2 text-accent/70" />

          <div className="relative space-y-6 md:space-y-8">
            {ROWS.map((row) => (
              <div key={row.id} className={`${TRACK} ${row.animation}`}>
                <ul className="flex shrink-0 items-center motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6">
                  {row.partners.map((partner) => (
                    <PartnerLogo key={partner.id} partner={partner} />
                  ))}
                </ul>
                <ul aria-hidden="true" className="flex shrink-0 items-center motion-reduce:hidden">
                  {Array.from({ length: DECORATIVE_SETS }, (_, set) =>
                    row.partners.map((partner) => (
                      <PartnerLogo key={`${set}-${partner.id}`} partner={partner} decorative />
                    )),
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <motion.div
        variants={fadeUp}
        {...reveal}
        className="mx-auto mt-12 flex max-w-7xl flex-col items-center justify-center gap-4 px-4 sm:flex-row sm:gap-8 sm:px-6 md:mt-16 lg:px-8"
      >
        <p className="text-fg-muted">
          {cta.question}{' '}
          <a
            href={cta.href}
            className={`group relative inline-flex items-center gap-1.5 rounded-sm font-semibold text-accent-ink ${FOCUS_RING}`}
          >
            {cta.label}
            <ArrowRight className="size-4 transition-transform duration-300 ease-thread group-hover:translate-x-1 motion-reduce:transition-none" />
            <ThreadLine className="absolute -bottom-1 left-0 h-1.5 w-[calc(100%-1.375rem)]" />
          </a>
        </p>

        {/* A CSS-only pause switch (WCAG 2.2.2): a checkbox the rows watch through :has(). */}
        <label className="relative inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-fg-muted transition-colors select-none hover:text-fg has-checked:text-fg has-focus-visible:ring-2 has-focus-visible:ring-accent-ink has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-bg motion-reduce:hidden">
          <input type="checkbox" aria-label={pause.label} className="peer sr-only" />
          <StitchBorder run={false} className="text-fg-muted/50" />
          <Pause className="size-4 peer-checked:hidden" />
          <Play className="hidden size-4 peer-checked:block" />
          <span aria-hidden="true" className="peer-checked:hidden">
            {pause.pause}
          </span>
          <span aria-hidden="true" className="hidden peer-checked:inline">
            {pause.play}
          </span>
        </label>
      </motion.div>
    </section>
  )
}
