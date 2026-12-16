import { CheckCircle2, Search } from 'lucide-react'
import { motion } from 'motion/react'
import { useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { categories } from '../../data/categories.js'
import { hero } from '../../data/hero.js'
import { iconMap } from '../../data/iconMap.js'
import { stats } from '../../data/stats.js'
import useLoaderDone from '../../hooks/useLoaderDone.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { deepenForWhiteText } from '../../lib/color.js'
import { ease } from '../../lib/motion.js'
import Knot from '../thread/Knot.jsx'
import StitchBorder from '../thread/StitchBorder.jsx'
import ThreadUnderline from '../thread/ThreadUnderline.jsx'
import LoomCanvas from './LoomCanvas.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:outline-none'

const ngoStat = stats.find((stat) => stat.id === hero.eyebrow.statId)
const EYEBROW = `${hero.eyebrow.lead} ${ngoStat.value.toLocaleString('en-IN')}${ngoStat.suffix} ${hero.eyebrow.trail}`

// Selected tags are filled with their dye; a few light dyes are deepened so white text keeps AA.
const CAUSES = categories.map((category) => ({
  ...category,
  Icon: iconMap[category.icon],
  fill: deepenForWhiteText(category.dye),
}))

const LEAD = hero.heading.lead.split(' ')
const EMPHASIS = hero.heading.emphasis.split(' ')
const TRAIL = hero.heading.trail.split(' ')
const WORD_DELAY = 0.1
const WORD_STAGGER = 0.07
// When the last heading word has started; the rest of the hero follows from here.
const AFTER_HEADING = WORD_DELAY + (LEAD.length + EMPHASIS.length + TRAIL.length) * WORD_STAGGER

/** Fade plus a 24px rise; custom is the delay in seconds. */
const rise = {
  hidden: { opacity: 0, y: 24 },
  visible: (delay = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.7, ease, delay } }),
}

/** Heading words rise 40px one after another; custom is the word's index. */
const word = {
  hidden: { opacity: 0, y: 40 },
  visible: (index = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease, delay: WORD_DELAY + index * WORD_STAGGER },
  }),
}

/** Heading words as motion spans with plain spaces between them. */
function wordSpans(words, start, motionProps) {
  return words.flatMap((text, i) => [
    i > 0 ? ' ' : null,
    <motion.span
      key={`${text}-${start + i}`}
      className="inline-block"
      variants={word}
      custom={start + i}
      {...motionProps}
    >
      {text}
    </motion.span>,
  ])
}

/** Landing hero: headline, job search and cause tags over the 3D loom. */
export default function Hero() {
  const navigate = useNavigate()
  const reducedMotion = usePrefersReducedMotion()
  const loaderDone = useLoaderDone()
  const headingId = useId()
  const inputId = useId()
  const causesId = useId()
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(null)

  const selected = CAUSES.find((cause) => cause.id === selectedCategory)
  // Reduced motion: everything is shown at once, with no reveal. Otherwise the entrance
  // waits until the loading screen leaves, so it plays in view.
  const motionProps = reducedMotion
    ? { initial: false, animate: 'visible' }
    : { initial: 'hidden', animate: loaderDone ? 'visible' : 'hidden' }

  function handleSubmit(event) {
    event.preventDefault()
    const q = query.trim()
    if (!q && !selectedCategory) {
      inputRef.current?.focus()
      return
    }
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (selectedCategory) params.set('category', selectedCategory)
    // TODO: /jobs shows the 404 page until the jobs listing is built.
    navigate(`${hero.search.path}?${params}`)
  }

  return (
    <section
      id="search"
      aria-labelledby={headingId}
      className="relative isolate flex min-h-[100svh] items-center overflow-hidden"
    >
      <LoomCanvas dye={selected?.dye ?? null} className="absolute inset-0 -z-10" />

      {/* Veils from the page background to transparent keep the text readable over the threads. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_62%_at_50%_50%,var(--bg)_42%,transparent_88%)] lg:hidden" />
        <div className="absolute inset-0 hidden bg-linear-to-r from-bg from-20% via-bg/75 via-45% to-transparent to-75% lg:block" />
        <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-bg to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-bg to-transparent" />
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 pt-28 pb-24 sm:px-6 md:pt-32 lg:px-8">
        <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
          <motion.p
            variants={rise}
            custom={0}
            {...motionProps}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3.5 py-1.5 text-[0.6875rem] font-semibold tracking-[0.06em] text-accent-ink uppercase shadow-soft backdrop-blur-sm sm:gap-2.5 sm:px-4 sm:text-xs sm:tracking-[0.2em]"
          >
            <Knot size="sm" />
            {EYEBROW}
          </motion.p>

          <h1 id={headingId} className="mt-6 text-balance">
            {wordSpans(LEAD, 0, motionProps)}{' '}
            <ThreadUnderline delay={AFTER_HEADING}>
              <em>{wordSpans(EMPHASIS, LEAD.length, motionProps)}</em>
            </ThreadUnderline>{' '}
            {wordSpans(TRAIL, LEAD.length + EMPHASIS.length, motionProps)}
          </h1>

          <motion.p
            variants={rise}
            custom={AFTER_HEADING - 0.1}
            {...motionProps}
            className="mx-auto mt-6 max-w-xl text-lg text-fg-muted sm:text-xl lg:mx-0"
          >
            {hero.subtext}
          </motion.p>

          <motion.form
            role="search"
            onSubmit={handleSubmit}
            variants={rise}
            custom={AFTER_HEADING}
            {...motionProps}
            className="group relative mt-8 flex flex-col gap-2 rounded-2xl bg-surface/90 p-2 shadow-soft backdrop-blur-md sm:flex-row sm:items-center sm:rounded-full"
          >
            <StitchBorder
              radius={16}
              run={false}
              className="text-fg/25 transition-colors group-focus-within:text-accent sm:hidden"
            />
            <StitchBorder
              run={false}
              className="hidden text-fg/25 transition-colors group-focus-within:text-accent sm:block"
            />
            <div className="relative flex min-w-0 flex-1 items-center">
              <Search className="pointer-events-none absolute left-4 size-5 text-fg-muted" />
              <label htmlFor={inputId} className="sr-only">
                {hero.search.label}
              </label>
              <input
                ref={inputRef}
                id={inputId}
                type="search"
                name="q"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={hero.search.label}
                autoComplete="off"
                enterKeyHint="search"
                className="h-12 w-full min-w-0 rounded-full bg-transparent pr-4 pl-12 text-fg placeholder:text-fg-muted focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:outline-none"
              />
            </div>
            <button
              type="submit"
              className={`thread-shine inline-flex h-12 w-full shrink-0 items-center justify-center rounded-full bg-accent px-7 font-semibold text-indigo focus-visible:ring-offset-surface sm:w-auto ${FOCUS_RING}`}
            >
              {hero.search.submit}
            </button>
          </motion.form>

          <div className="mt-8">
            <motion.p
              id={causesId}
              variants={rise}
              custom={AFTER_HEADING + 0.1}
              {...motionProps}
              className="text-sm font-semibold text-fg-muted"
            >
              {hero.causesLabel}
            </motion.p>
            <ul
              aria-labelledby={causesId}
              className="mt-3 flex flex-wrap justify-center gap-2 lg:justify-start"
            >
              {CAUSES.map((cause, index) => {
                const { Icon } = cause
                const pressed = cause.id === selectedCategory
                return (
                  <motion.li
                    key={cause.id}
                    variants={rise}
                    custom={AFTER_HEADING + 0.15 + index * 0.05}
                    {...motionProps}
                  >
                    <button
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => setSelectedCategory(pressed ? null : cause.id)}
                      style={{ '--dye': cause.dye, '--fill': cause.fill }}
                      className={`group inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 py-1.5 pr-3.5 pl-3 text-sm font-medium text-fg backdrop-blur-sm transition-colors duration-300 hover:border-[color:var(--dye)] focus-visible:ring-offset-bg aria-pressed:border-[color:var(--fill)] aria-pressed:bg-[color:var(--fill)] aria-pressed:text-white motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                      <Icon className="size-4 text-fg-muted transition-colors group-aria-pressed:text-white" />
                      {cause.label}
                      <span
                        aria-hidden="true"
                        className="size-2 rounded-full bg-[color:var(--dye)] group-aria-pressed:bg-white"
                      />
                    </button>
                  </motion.li>
                )
              })}
            </ul>
          </div>

          <motion.ul
            variants={rise}
            custom={AFTER_HEADING + 0.6}
            {...motionProps}
            className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-fg-muted lg:justify-start"
          >
            {hero.trust.map((item) => (
              <li key={item} className="inline-flex items-center gap-2">
                <CheckCircle2 className="size-4.5 text-leaf" />
                {item}
              </li>
            ))}
          </motion.ul>
        </div>
      </div>

      {/* Scroll cue: a short thread sliding down its track. Hidden for reduced motion. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 motion-safe:flex"
      >
        <span className="relative h-12 w-0.5 overflow-hidden rounded-full bg-fg/10">
          <span className="absolute inset-x-0 top-0 h-1/2 rounded-full bg-accent motion-safe:animate-thread-fall" />
        </span>
        <span className="size-1.5 rounded-full bg-accent" />
      </div>
    </section>
  )
}
