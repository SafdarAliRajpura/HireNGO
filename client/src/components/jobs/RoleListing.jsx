import { useLenis } from 'lenis/react'
import { motion } from 'motion/react'
import { useId, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { JOBS_PER_PAGE } from '../../data/jobOptions.js'
import useApi from '../../hooks/useApi.js'
import useLoaderDone from '../../hooks/useLoaderDone.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import ThreadUnderline from '../thread/ThreadUnderline.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'
import FilterSidebar from './FilterSidebar.jsx'
import JobCard from './JobCard.jsx'
import JobCardSkeleton from './JobCardSkeleton.jsx'
import JobSearch from './JobSearch.jsx'
import JobsMessage from './JobsMessage.jsx'
import Pagination from './Pagination.jsx'
import SortSelect from './SortSelect.jsx'

const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const SKELETONS = Array.from({ length: 6 }, (_, i) => i)
const GRID = 'grid gap-6 sm:grid-cols-2'

/**
 * A listing of open roles: the jobs at /jobs, the internships at /internships and the fellowships
 * at /fellowships. The search sits above the results and the filters in a sidebar beside them
 * (above them on phones, behind a "Filters" button). The filters live in the URL; each card opens
 * the role's own page.
 * page is the listing's copy (pages.jobs, internshipsPage or fellowshipsPage). listing says how
 * its filters read from and write to the URL and which API path gives the results ({ read,
 * toParams, apiPath, count, none }, from lib/jobFilters.js, lib/internshipFilters.js or
 * lib/fellowshipFilters.js). Filters is its sidebar's filters component, given { filters,
 * onChange }. intro, if given, shows between the header and the search.
 */
export default function RoleListing({ page, listing, Filters, intro = null }) {
  usePageMeta(page.meta)
  const headingId = useId()
  const loaderDone = useLoaderDone()
  const lenis = useLenis()
  const resultsRef = useRef(null)
  const resultsHeadingRef = useRef(null)
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = listing.read(searchParams)
  const apiPath = listing.apiPath(filters)
  const active = listing.count(filters)
  const { status, data, dataPath, retry } = useApi(apiPath)
  const search = `?${searchParams}`

  // keepScroll tells ScrollToTop not to glide back up: the page stays where the reader is.
  function update(changes, { push = false } = {}) {
    const next = { ...filters, page: 1, ...changes }
    setSearchParams(listing.toParams(next), { replace: !push, preventScrollReset: true, state: { keepScroll: true } })
  }

  function scrollToResults() {
    const results = resultsRef.current
    if (!results) return
    if (lenis) lenis.scrollTo(results)
    else results.scrollIntoView({ block: 'start' })
  }

  function goToPage(number) {
    update({ page: number }, { push: true })
    scrollToResults()
  }

  // From the phones' "Show …" button: the filters close, so focus moves on to the results.
  function showResults() {
    resultsHeadingRef.current?.focus({ preventScroll: true })
    scrollToResults()
  }

  // The sidebar's "Clear filters" keeps the search; the empty results' button clears both.
  function clearFilters() {
    update(listing.none)
  }

  function clearAll() {
    update({ ...listing.none, q: '' })
  }

  const firstLoad = status === 'loading' && !data
  const updating = status === 'loading' && Boolean(data) && dataPath !== apiPath
  const total = data?.total ?? 0
  const from = total === 0 ? 0 : (data.page - 1) * data.limit + 1
  const to = Math.min(total, (data?.page ?? 1) * (data?.limit ?? JOBS_PER_PAGE))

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
      <ul className={GRID}>
        {SKELETONS.map((key) => (
          <li key={key}>
            <JobCardSkeleton />
          </li>
        ))}
      </ul>
    )
  } else if (data.items.length === 0) {
    results = (
      <JobsMessage
        heading={page.empty.heading}
        body={page.empty.body}
        action={filters.q || active > 0 ? { label: page.empty.action, onClick: clearAll } : null}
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
          className={`${GRID} transition-opacity duration-300 motion-reduce:transition-none ${updating ? 'opacity-50' : ''}`}
        >
          {data.items.map((job) => (
            <motion.li key={job._id} variants={fadeUp}>
              <JobCard job={job} from={search} />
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
      <section aria-labelledby={headingId} className="relative isolate overflow-hidden">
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
          <motion.h1 variants={fadeUp} id={headingId} className="mt-4 text-balance">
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

      {intro}

      <div className={`${WRAPPER} pb-20 md:pb-28`}>
        {/* Phones: search, the Filters button, then the results. From lg the filters move into a
            sidebar on the left, beside the search and the results. */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-10 xl:grid-cols-[18rem_minmax(0,1fr)]">
          <div className="rounded-3xl border border-border bg-surface p-3 shadow-soft sm:p-4 lg:col-start-2 lg:row-start-1">
            <JobSearch
              key={filters.q}
              query={filters.q}
              onSearch={(q) => update({ q }, { push: true })}
              copy={page.search}
            />
          </div>

          <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
            <FilterSidebar
              active={active}
              onClear={clearFilters}
              count={firstLoad || status === 'error' ? '' : page.results.count(total)}
              onShowResults={showResults}
              copy={page.filters}
            >
              <Filters filters={filters} onChange={(changes) => update(changes)} />
            </FilterSidebar>
          </div>

          <section
            ref={resultsRef}
            aria-labelledby="results-heading"
            aria-busy={status === 'loading'}
            className="mt-4 min-w-0 scroll-mt-6 lg:col-start-2 lg:row-start-2 lg:mt-0"
          >
            <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <div>
                <h2
                  ref={resultsHeadingRef}
                  id="results-heading"
                  tabIndex={-1}
                  className="text-2xl focus:outline-none sm:text-3xl"
                >
                  {page.results.label}
                </h2>
                {/* Announced when a search or filter changes the count. */}
                <p role="status" className="mt-1 text-sm font-semibold text-fg-muted">
                  {firstLoad || status === 'error' ? (
                    <span className="sr-only">{status === 'error' ? '' : page.results.loading}</span>
                  ) : (
                    <>
                      {page.results.count(total)}
                      {data.pages > 1 && (
                        <span className="font-normal"> · {page.results.range(from, to, total)}</span>
                      )}
                    </>
                  )}
                </p>
              </div>
              <SortSelect label={page.filters.sort} value={filters.sort} onChange={(sort) => update({ sort })} />
            </div>
            {results}
          </section>
        </div>
      </div>
    </>
  )
}
