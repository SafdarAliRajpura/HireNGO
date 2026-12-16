import { ArrowRight, ArrowUp } from 'lucide-react'
import { MotionConfig, motion } from 'motion/react'
import Logo from './components/brand/Logo.jsx'
import SmoothScroll from './components/layout/SmoothScroll.jsx'
import ThemeToggle from './components/layout/ThemeToggle.jsx'
import Knot from './components/thread/Knot.jsx'
import StitchBorder from './components/thread/StitchBorder.jsx'
import ThreadUnderline from './components/thread/ThreadUnderline.jsx'
import WovenPattern from './components/thread/WovenPattern.jsx'
import { demo } from './data/demo.js'
import { site } from './data/site.js'
import useScrollTo from './hooks/useScrollTo.js'
import { fadeUp, reveal, stagger } from './lib/motion.js'
import ThemeProvider from './theme/ThemeProvider.jsx'

const wrapper = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const focusRing =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'
const eyebrow = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const card =
  'group relative rounded-3xl border border-border bg-surface p-6 shadow-soft transition-[translate,box-shadow] duration-300 ease-thread hover:-translate-y-1 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0'
const cardStitch = 'text-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100'

// Temporary smoke test for the design foundations. Replaced by real sections later.
export default function App() {
  const scrollTo = useScrollTo()
  const { swatches } = demo

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <SmoothScroll>
          <header className={`${wrapper} flex items-center justify-between py-5`}>
            <a href="#top" className={`rounded-full ${focusRing}`}>
              <Logo />
            </a>
            <ThemeToggle />
          </header>

          <main id="top">
            <section className="relative overflow-hidden">
              <WovenPattern
                color="var(--fg)"
                weftColor="var(--accent)"
                opacity={0.08}
                className="[mask-image:linear-gradient(to_left,black,transparent_65%)]"
              />
              <div className={`${wrapper} relative py-20 md:py-28`}>
                <motion.div variants={stagger} {...reveal} className="max-w-3xl">
                  <motion.p variants={fadeUp} className={`flex items-center gap-3 ${eyebrow}`}>
                    <Knot />
                    {demo.eyebrow}
                  </motion.p>
                  <motion.h1 variants={fadeUp} className="mt-6">
                    {demo.heading.lead}{' '}
                    <em>
                      <ThreadUnderline>{demo.heading.emphasis}</ThreadUnderline>
                    </em>{' '}
                    {demo.heading.trail}
                  </motion.h1>
                  <motion.p variants={fadeUp} className="mt-6 max-w-xl text-lg text-fg-muted">
                    {demo.intro}
                  </motion.p>
                  <motion.div
                    variants={fadeUp}
                    className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center"
                  >
                    <a
                      href="#swatches"
                      className={`thread-shine inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-indigo ${focusRing}`}
                    >
                      {demo.primaryCta}
                      <ArrowRight className="size-4" />
                    </a>
                    <a
                      href="#swatches"
                      className={`group relative inline-flex items-center justify-center rounded-full px-6 py-3 font-semibold text-fg transition-colors hover:text-accent-ink ${focusRing}`}
                    >
                      <StitchBorder className="text-fg-muted transition-colors group-hover:text-accent group-focus-visible:text-accent" />
                      {demo.secondaryCta}
                    </a>
                  </motion.div>
                </motion.div>
              </div>
            </section>

            <section id="swatches" className="border-t border-border">
              <div className={`${wrapper} py-20 md:py-28`}>
                <motion.div variants={stagger} {...reveal}>
                  <motion.p variants={fadeUp} className={eyebrow}>
                    {swatches.eyebrow}
                  </motion.p>
                  <motion.h2 variants={fadeUp} className="mt-4">
                    {swatches.heading.lead} <em>{swatches.heading.emphasis}</em>
                  </motion.h2>
                  <motion.p variants={fadeUp} className="mt-4 text-fg-muted">
                    {swatches.hint}
                  </motion.p>

                  <div className="mt-12 grid gap-6 md:grid-cols-3">
                    <motion.article variants={fadeUp} className={card}>
                      <StitchBorder inset={6} radius={24} className={cardStitch} />
                      <div className="relative h-40 overflow-hidden rounded-2xl border border-border bg-bg">
                        <WovenPattern color="var(--fg)" weftColor="var(--accent)" opacity={0.55} />
                      </div>
                      <h3 className="mt-6 text-xl">{swatches.weave.title}</h3>
                      <p className="mt-2 text-fg-muted">{swatches.weave.text}</p>
                    </motion.article>

                    <motion.article variants={fadeUp} className={card}>
                      <StitchBorder inset={6} radius={24} className={cardStitch} />
                      <h3 className="text-xl">{swatches.type.title}</h3>
                      <div className="mt-4 flex items-end gap-4">
                        <span className="type-display text-7xl leading-none">
                          {swatches.type.displaySample}
                        </span>
                        <em className="type-display text-7xl leading-none text-accent-ink">
                          {swatches.type.displaySample}
                        </em>
                      </div>
                      <p className={`mt-4 ${eyebrow}`}>{swatches.type.display}</p>
                      <p className="mt-6 text-fg">{swatches.type.bodySample}</p>
                      <p className={`mt-2 ${eyebrow}`}>{swatches.type.body}</p>
                    </motion.article>

                    <motion.article variants={fadeUp} className={card}>
                      <StitchBorder inset={6} radius={24} className={cardStitch} />
                      <h3 className="text-xl">{swatches.colours.title}</h3>
                      <ul className="mt-4 grid grid-cols-3 gap-4">
                        {swatches.colours.items.map((colour) => (
                          <li key={colour.name} className="flex flex-col items-center gap-2 text-center">
                            <span
                              className={`size-12 rounded-full border border-border ${colour.className}`}
                            />
                            <span className="text-xs text-fg-muted">{colour.name}</span>
                          </li>
                        ))}
                      </ul>
                    </motion.article>
                  </div>
                </motion.div>
              </div>
            </section>
          </main>

          <footer className="border-t border-border">
            <div
              className={`${wrapper} flex flex-col items-center gap-4 py-8 text-center sm:flex-row sm:justify-between sm:text-left`}
            >
              <Logo showWordmark={false} />
              <p className="text-sm text-fg-muted">{site.tagline}</p>
              <button
                type="button"
                onClick={() => scrollTo('top')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-fg transition-colors hover:text-accent-ink ${focusRing}`}
              >
                <ArrowUp className="size-4" />
                {demo.backToTop}
              </button>
            </div>
          </footer>
        </SmoothScroll>
      </MotionConfig>
    </ThemeProvider>
  )
}
