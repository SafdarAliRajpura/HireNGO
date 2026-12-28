import { useLenis } from 'lenis/react'
import { motion } from 'motion/react'
import { useRef } from 'react'
import { useSearchParams } from 'react-router'
import JobSearch from '../components/jobs/JobSearch.jsx'
import JobsMessage from '../components/jobs/JobsMessage.jsx'
import Pagination from '../components/jobs/Pagination.jsx'
import NgoCard from '../components/ngos/NgoCard.jsx'
import NgoCardSkeleton from '../components/ngos/NgoCardSkeleton.jsx'
import NgoFilters from '../components/ngos/NgoFilters.jsx'
import ThreadUnderline from '../components/thread/ThreadUnderline.jsx'
import WovenPattern from '../components/thread/WovenPattern.jsx'
import { NGOS_PER_PAGE, ngoDirectory as page } from '../data/ngos.js'
import useApi from '../hooks/useApi.js'
import useLoaderDone from '../hooks/useLoaderDone.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { fadeUp, stagger } from '../lib/motion.js'
import { hasNgoFilters, ngosApiPath, readNgoFilters, toNgoSearchParams } from '../lib/ngoDirectory.js'

const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const SKELETONS = Array.from({ length: 6 }, (_, i) => i)

/**
 * The NGO directory: search and filter the verified NGOs. The filters live in the URL, the
 * results come from GET /api/v1/ngos, and each card opens the NGO's profile.
 */
export default function Ngos() {
  usePageMeta(page.meta)
  const loaderDone = useLoaderDone()
  const lenis = useLenis()
  const resultsRef = useRef(null)
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = readNgoFilters(searchParams)
  const apiPath = ngosApiPath(filters)
  const { status, data, dataPath, retry } = useApi(apiPath)
  const search = `?${searchParams}`

  // keepScroll tells ScrollToTop not to glide back up: the page stays where the reader is.
  function update(changes, { push = false } = {}) {
    const next = { ...filters, page: 1, ...changes }
    setSearchParams(toNgoSearchParams(next), { replace: !push, preventScrollReset: true, state: { keepScroll: true } })
  }

  function goToPage(number) {
    update({ page: number }, { push: true })
    const results = resultsRef.current
    if (!results) return
    if (lenis) lenis.scrollTo(results)
    else results.scrollIntoView({ block: 'start' })
  }

  function clearFilters() {
    update({ q: '', category: [], sdg: '', state: '' })
  }

  const firstLoad = status === 'loading' && !data
  const updating = status === 'loading' && Boolean(data) && dataPath !== apiPath
  const total = data?.total ?? 0
  const from = total === 0 ? 0 : (data.page - 1) * data.limit + 1
  const to = Math.min(total, (data?.page ?? 1) * (data?.limit ?? NGOS_PER_PAGE))

  let results
  if (status === 'error') {
    results = (
      <JobsMessage
        role="alert"
        heading={page.error.heading}
        body={page.error.body}
        action={{ label: page.error.action, onClick: retry }}
      />
    )
  } else if (firstLoad) {
    results = (
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {SKELETONS.map((key) => (
          <li key={key}>
            <NgoCardSkeleton />
          </li>
        ))}
      </ul>
    )
  } else if (data.items.length === 0) {
    results = (
      <JobsMessage
        heading={page.empty.heading}
        body={page.empty.body}
        action={hasNgoFilters(filters) ? { label: page.empty.action, onClick: clearFilters } : null}
      />
    )
  } else {
    results = (
      <>
        <motion.ul
          key={dataPath}
          variants={stagger}
          initial="hidden"
          animate="visible"
          className={`grid gap-6 transition-opacity duration-300 sm:grid-cols-2 lg:grid-cols-3 motion-reduce:transition-none ${updating ? 'opacity-50' : ''}`}
        >
          {data.items.map((ngo) => (
            <motion.li key={ngo.slug} variants={fadeUp}>
              <NgoCard ngo={ngo} from={search} />
            </motion.li>
          ))}
        </motion.ul>
        <Pagination page={data.page} pages={data.pages} onChange={goToPage} />
      </>
    )
  }

  return (
    <>
      {/* Header over a faint weave that fades out toward the filters. */}
      <section aria-labelledby="ngos-heading" className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent)]"
        >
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
          <motion.h1 variants={fadeUp} id="ngos-heading" className="mt-4 text-balance">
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

      <div className={`${WRAPPER} pb-20 md:pb-28`}>
        {/* Search and filters on one card. */}
        <section
          aria-label={page.filters.label}
          className="rounded-3xl border border-border bg-surface p-4 shadow-soft sm:p-6 lg:p-8"
        >
          <JobSearch
            key={filters.q}
            query={filters.q}
            onSearch={(q) => update({ q }, { push: true })}
            copy={page.search}
          />
          <div className="mt-6">
            <NgoFilters
              filters={filters}
              onChange={(changes) => update(changes)}
              onClear={clearFilters}
              hasFilters={hasNgoFilters(filters)}
            />
          </div>
        </section>

        <section
          ref={resultsRef}
          aria-labelledby="ngo-results-heading"
          aria-busy={status === 'loading'}
          className="mt-10 scroll-mt-6 md:mt-14"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id="ngo-results-heading" className="text-2xl sm:text-3xl">
              {page.results.label}
            </h2>
            {/* Announced when a search or filter changes the count. */}
            <p role="status" className="text-sm font-semibold text-fg-muted">
              {firstLoad || status === 'error' ? (
                <span className="sr-only">{status === 'error' ? '' : page.results.loading}</span>
              ) : (
                <>
                  {page.results.count(total)}
                  {data.pages > 1 && <span className="font-normal"> · {page.results.range(from, to, total)}</span>}
                </>
              )}
            </p>
          </div>
          {results}
        </section>
      </div>
    </>
  )
}
