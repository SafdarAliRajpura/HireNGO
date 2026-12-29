import { motion } from 'motion/react'
import AdvisorCard from '../components/about/AdvisorCard.jsx'
import MissionVision from '../components/about/MissionVision.jsx'
import StoryTimeline from '../components/about/StoryTimeline.jsx'
import ValueSwatch from '../components/about/ValueSwatch.jsx'
import WeaveParallax from '../components/about/WeaveParallax.jsx'
import StitchBorder from '../components/thread/StitchBorder.jsx'
import ThreadUnderline from '../components/thread/ThreadUnderline.jsx'
import WovenPattern from '../components/thread/WovenPattern.jsx'
import ThreadLink from '../components/transitions/ThreadLink.jsx'
import { advisors } from '../data/advisors.js'
import { pages } from '../data/pages.js'
import { site } from '../data/site.js'
import { values } from '../data/values.js'
import useLoaderDone from '../hooks/useLoaderDone.js'
import usePageMeta from '../hooks/usePageMeta.js'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion.js'
import { fadeUp, reveal, stagger } from '../lib/motion.js'

const page = pages.about
const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const BUTTON = 'inline-flex items-center justify-center rounded-full px-6 py-3 font-semibold'
const FOCUS_RING_INDIGO =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-indigo focus-visible:outline-none'

/** About Us, themed "The Weave": who we are, what we value, our story and our advisors. */
export default function About() {
  usePageMeta(page.meta)
  const reducedMotion = usePrefersReducedMotion()
  // The header's entrance waits until the loading screen leaves.
  const loaderDone = useLoaderDone()

  return (
    <>
      {/* Header over a large, slow weave that drifts with the pointer. */}
      <section aria-labelledby="about-heading" className="relative isolate overflow-hidden">
        <WeaveParallax />
        <motion.div
          variants={stagger}
          initial="hidden"
          animate={loaderDone ? 'visible' : 'hidden'}
          className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 md:py-28 lg:px-8"
        >
          <motion.p variants={fadeUp} className={EYEBROW}>
            {page.eyebrow}
          </motion.p>
          <motion.h1 variants={fadeUp} id="about-heading" className="mt-4 text-balance">
            {page.heading.lead}{' '}
            <ThreadUnderline delay={0.6}>
              <em>{page.heading.emphasis}</em>
            </ThreadUnderline>{' '}
            {page.heading.trail}
          </motion.h1>
          <motion.p variants={fadeUp} className="mx-auto mt-6 max-w-2xl text-lg text-fg-muted">
            {site.about.intro}
          </motion.p>
        </motion.div>
      </section>

      <MissionVision />

      {/* Core values as fabric swatches. */}
      <section aria-labelledby="values-heading" className={`${WRAPPER} py-20 md:py-28`}>
        <motion.div variants={stagger} {...reveal} className="mx-auto max-w-2xl text-center">
          <motion.p variants={fadeUp} className={EYEBROW}>
            {page.values.eyebrow}
          </motion.p>
          <motion.h2 variants={fadeUp} id="values-heading" className="mt-4 text-balance">
            {page.values.heading.lead} <em>{page.values.heading.emphasis}</em>
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-4 text-fg-muted">
            {page.values.subtext} {!reducedMotion && page.values.hint}
          </motion.p>
        </motion.div>
        <motion.ul
          variants={stagger}
          {...reveal}
          className="mt-12 grid gap-6 sm:grid-cols-2 md:mt-16 lg:grid-cols-3"
        >
          {values.map((value) => (
            <motion.li key={value.id} variants={fadeUp}>
              <ValueSwatch value={value} />
            </motion.li>
          ))}
        </motion.ul>
      </section>

      {/* Our story. */}
      <section aria-labelledby="story-heading" className="mx-auto max-w-5xl overflow-x-clip px-4 py-20 sm:px-6 md:py-28 lg:px-8">
        <motion.div variants={stagger} {...reveal} className="mx-auto max-w-2xl text-center">
          <motion.p variants={fadeUp} className={EYEBROW}>
            {page.story.eyebrow}
          </motion.p>
          <motion.h2 variants={fadeUp} id="story-heading" className="mt-4 text-balance">
            {page.story.heading.lead} <em>{page.story.heading.emphasis}</em> {page.story.heading.trail}
          </motion.h2>
        </motion.div>
        <div className="mt-12 md:mt-16">
          <StoryTimeline />
        </div>
      </section>

      {/* Advisory board, on a deeper band. */}
      <section aria-labelledby="advisors-heading" className="bg-band py-20 md:py-28">
        <div className={WRAPPER}>
          <motion.div variants={stagger} {...reveal} className="mx-auto max-w-2xl text-center">
            <motion.p variants={fadeUp} className={EYEBROW}>
              {page.advisors.eyebrow}
            </motion.p>
            <motion.h2 variants={fadeUp} id="advisors-heading" className="mt-4 text-balance">
              {page.advisors.heading.lead} <em>{page.advisors.heading.emphasis}</em>
            </motion.h2>
            <motion.p variants={fadeUp} className="mt-4 text-fg-muted">
              {page.advisors.subtext}
            </motion.p>
          </motion.div>
          <motion.ul
            variants={stagger}
            {...reveal}
            className="mt-12 grid gap-6 sm:grid-cols-2 md:mt-16 lg:grid-cols-3"
          >
            {advisors.map((advisor, index) => (
              <motion.li key={advisor.id} variants={fadeUp}>
                <AdvisorCard advisor={advisor} index={index} />
              </motion.li>
            ))}
          </motion.ul>
        </div>
      </section>

      {/* Closing call to action: night colours on an indigo band in both themes. */}
      <section aria-labelledby="about-cta-heading" className={`${WRAPPER} py-20 md:py-28`}>
        <motion.div
          variants={stagger}
          {...reveal}
          data-theme="dark"
          className="relative isolate overflow-hidden rounded-[2rem] bg-indigo px-6 py-16 text-center text-fg sm:px-10 md:py-20"
        >
          <WovenPattern color="var(--fg)" weftColor="var(--accent)" density={0.8} opacity={0.08} />
          <motion.h2 variants={fadeUp} id="about-cta-heading" className="relative text-balance">
            {page.cta.heading.lead} <em>{page.cta.heading.emphasis}</em>
            {page.cta.heading.trail}
          </motion.h2>
          <motion.p variants={fadeUp} className="relative mx-auto mt-4 max-w-xl text-fg-muted">
            {page.cta.body}
          </motion.p>
          <motion.div
            variants={fadeUp}
            className="relative mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <ThreadLink to={page.cta.primary.to} className={`${BUTTON} thread-shine bg-accent text-indigo ${FOCUS_RING_INDIGO}`}>
              {page.cta.primary.label}
            </ThreadLink>
            <ThreadLink to={page.cta.secondary.to} className={`${BUTTON} group relative text-fg ${FOCUS_RING_INDIGO}`}>
              <StitchBorder className="text-accent" />
              {page.cta.secondary.label}
            </ThreadLink>
          </motion.div>
        </motion.div>
      </section>
    </>
  )
}
