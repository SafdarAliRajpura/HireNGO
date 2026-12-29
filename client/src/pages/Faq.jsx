import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import FaqItem from '../components/faq/FaqItem.jsx'
import FaqTabs from '../components/faq/FaqTabs.jsx'
import StillStuck from '../components/faq/StillStuck.jsx'
import { FOCUS_RING } from '../components/forms/fieldStyles.js'
import JobSearch from '../components/jobs/JobSearch.jsx'
import JobsMessage from '../components/jobs/JobsMessage.jsx'
import StitchBorder from '../components/thread/StitchBorder.jsx'
import ThreadUnderline from '../components/thread/ThreadUnderline.jsx'
import WovenPattern from '../components/thread/WovenPattern.jsx'
import { faqPage as page } from '../data/faq.js'
import useApi from '../hooks/useApi.js'
import useLoaderDone from '../hooks/useLoaderDone.js'
import usePageMeta from '../hooks/usePageMeta.js'
import {
  FAQ_API,
  faqCounts,
  markedWords,
  questionKeyTarget,
  readFaqParams,
  searchFaqs,
  shownAudience,
  slugFromHash,
  toFaqSearchParams,
} from '../lib/faq.js'
import { fadeUp, stagger } from '../lib/motion.js'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const CARD = 'rounded-3xl border border-border bg-surface shadow-soft'
const SKELETONS = Array.from({ length: 5 }, (_, i) => i)

/**
 * The FAQ at /faq: the questions from GET /api/v1/faqs in three groups (?for=), a search across
 * all of them (?q=) and an accordion of answers threaded on a stitched line. Open all opens (or
 * closes) every question shown, and the arrow keys move between them. A link to /faq#slug opens
 * that question, in its group, and the page scrolls to it. "Still stuck?" ends the page with a way
 * to ask us.
 */
export default function Faq() {
  usePageMeta(page.meta)
  const loaderDone = useLoaderDone()
  const { hash } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { status, data, retry } = useApi(FAQ_API)

  const params = readFaqParams(searchParams)
  const linked = slugFromHash(hash)
  // What the reader opened or closed; until then, only the linked question is open.
  const [toggled, setToggled] = useState({})
  const isOpen = (slug) => toggled[slug] ?? slug === linked
  // The questions opened during this visit: their knots stay tied after they close.
  const [seen, setSeen] = useState({})
  const isSeen = (slug) => Boolean(seen[slug]) || slug === linked

  const items = data?.items ?? []
  const searching = params.q !== ''
  const audience = shownAudience(params.audience, items, linked)
  const shown = searching ? searchFaqs(items, params.q) : items.filter((item) => item.audience === audience)
  const words = searching ? markedWords(params.q) : []
  const allOpen = shown.length > 0 && shown.every((faq) => isOpen(faq.slug))

  function setOpen(slugs, open) {
    const changes = Object.fromEntries(slugs.map((slug) => [slug, open]))
    setToggled((current) => ({ ...current, ...changes }))
    if (open) setSeen((current) => ({ ...current, ...changes }))
  }

  // Up and Down step through the questions, Home and End jump to the first and last.
  function moveFocus(event) {
    const buttons = [...event.currentTarget.closest('ul').querySelectorAll('[data-faq-question]')]
    const next = questionKeyTarget(event.key, buttons.indexOf(event.currentTarget), buttons.length)
    if (next === null) return
    event.preventDefault()
    buttons[next].focus()
  }

  // keepScroll tells ScrollToTop not to glide back up: the page stays where the reader is.
  function search(q) {
    setSearchParams(toFaqSearchParams({ audience: params.audience, q }), {
      preventScrollReset: true,
      state: { keepScroll: true },
    })
  }

  let results
  if (status === 'error') {
    results = (
      <JobsMessage role="alert" heading={page.error.heading} body={page.error.body} action={{ label: page.error.action, onClick: retry }} />
    )
  } else if (!data) {
    results = (
      <ul aria-hidden="true" className={`${CARD} divide-y divide-border`}>
        {SKELETONS.map((key) => (
          <li key={key} className="flex items-center justify-between gap-4 px-5 py-6 sm:px-8">
            <span className="flex flex-1 items-center gap-3 sm:gap-4">
              <span className="size-3 shrink-0 rounded-full border-2 border-border" />
              <span className="h-5 w-3/4 animate-pulse rounded-full bg-fg/10 motion-reduce:animate-none" />
            </span>
            <span className="size-8 shrink-0 animate-pulse rounded-full bg-fg/10 motion-reduce:animate-none" />
          </li>
        ))}
      </ul>
    )
  } else if (shown.length === 0) {
    results = searching ? (
      <JobsMessage heading={page.empty.heading} body={page.empty.body} action={{ label: page.empty.action, onClick: () => search('') }} />
    ) : (
      <JobsMessage heading={page.none.heading} body={page.none.body} />
    )
  } else {
    results = (
      <ul className={`${CARD} divide-y divide-border`}>
        {shown.map((faq) => (
          <FaqItem
            key={faq.slug}
            faq={faq}
            open={isOpen(faq.slug)}
            seen={isSeen(faq.slug)}
            onToggle={() => setOpen([faq.slug], !isOpen(faq.slug))}
            onKeyDown={moveFocus}
            words={words}
            showGroup={searching}
          />
        ))}
      </ul>
    )
  }

  return (
    <>
      {/* Header over a faint weave that fades out toward the questions. */}
      <section aria-labelledby="faq-heading" className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent)]">
          <WovenPattern color="var(--fg)" weftColor="var(--accent)" density={0.7} opacity={0.07} />
        </div>
        <motion.div
          variants={stagger}
          initial="hidden"
          animate={loaderDone ? 'visible' : 'hidden'}
          className="mx-auto max-w-3xl px-4 pt-16 pb-12 text-center sm:px-6 md:pt-24 md:pb-16 lg:px-8"
        >
          <motion.p variants={fadeUp} className={EYEBROW}>
            {page.eyebrow}
          </motion.p>
          <motion.h1 variants={fadeUp} id="faq-heading" className="mt-4 text-balance">
            {page.heading.lead}{' '}
            <ThreadUnderline delay={0.6}>
              <em>{page.heading.emphasis}</em>
            </ThreadUnderline>
          </motion.h1>
          <motion.p variants={fadeUp} className="mx-auto mt-6 max-w-2xl text-lg text-fg-muted">
            {page.subtext}
          </motion.p>
        </motion.div>
      </section>

      <div className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 md:pb-28 lg:px-8">
        <section aria-label={page.search.label} className={`${CARD} space-y-4 p-4 sm:p-6`}>
          <JobSearch key={params.q} query={params.q} onSearch={search} copy={page.search} />
          {!searching && data && <FaqTabs current={audience} counts={faqCounts(items)} />}
        </section>

        <section aria-labelledby="faq-results-heading" aria-busy={status === 'loading'} className="mt-10 md:mt-14">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h2 id="faq-results-heading" className="text-2xl sm:text-3xl">
              {page.results.label}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {/* Announced when a search or group changes the count. */}
              <p role="status" className="text-sm font-semibold text-fg-muted">
                {!data || status === 'error' ? (
                  <span className="sr-only">{status === 'error' ? '' : page.results.loading}</span>
                ) : searching ? (
                  page.results.found(shown.length, params.q)
                ) : (
                  page.results.count(shown.length)
                )}
              </p>
              {data && status !== 'error' && shown.length > 1 && (
                <button
                  type="button"
                  onClick={() => setOpen(shown.map((faq) => faq.slug), !allOpen)}
                  className={`group relative inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-fg transition-colors duration-150 hover:text-accent-ink motion-reduce:transition-none ${FOCUS_RING}`}
                >
                  <StitchBorder className="text-fg-muted transition-colors group-hover:text-accent group-focus-visible:text-accent" />
                  {allOpen ? (
                    <ChevronsDownUp aria-hidden="true" className="size-4 shrink-0" />
                  ) : (
                    <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0" />
                  )}
                  {allOpen ? page.results.closeAll : page.results.openAll}
                </button>
              )}
            </div>
          </div>
          {results}
        </section>

        <StillStuck />
      </div>
    </>
  )
}
