import { Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { orgOpportunities } from '../../data/orgOpportunities.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import { itemHref } from '../../lib/appAreas.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import { newRolePath, rolesApiPath, rolesQueryFrom, rolesSearch } from '../../lib/orgOpportunities.js'
import JobsMessage from '../jobs/JobsMessage.jsx'
import Pagination from '../jobs/Pagination.jsx'
import Knot from '../thread/Knot.jsx'
import RoleFilters from './RoleFilters.jsx'
import RoleList from './RoleList.jsx'

const copy = orgOpportunities
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const POST = 'thread-shine inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold whitespace-nowrap text-indigo focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * The roles page for an organization that exists: the filters with their counts, then one page
 * of roles. ?status= picks the filter and ?page= the page. "Post a role" opens the posting
 * wizard. While the organization is suspended or closed its roles can only be read, and a note
 * says so. Coming back from the wizard, the list says what was published or saved.
 */
export default function RolesManager({ org, area, item }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  // What the wizard just did, kept here so the address can drop it: a reload says nothing.
  const [arrived, setArrived] = useState(() => location.state?.notice ?? null)
  const clearArrived = useCallback(() => setArrived(null), [])
  const query = rolesQueryFrom(searchParams)
  const path = rolesApiPath(org.id, query)
  const { status, data, dataPath, retry } = useAccountApi(path)
  const base = itemHref(area, item)
  const canChange = org.status === 'active'
  // Counts after a change, for the page they were made on. The filters keep the latest counts
  // while another page loads.
  const [changed, setChanged] = useState(null) // { path, counts }
  const counts = changed && changed.path === dataPath ? changed.counts : (data?.counts ?? null)
  const current = dataPath === path ? data : null

  useEffect(() => {
    if (location.state?.notice) navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null })
  }, [location, navigate])

  function changePage(page) {
    setSearchParams(new URLSearchParams(rolesSearch({ ...query, page }).slice(1)))
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {copy.eyebrow}
      </motion.p>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-2xl">
          <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
            {copy.heading.lead} <em>{copy.heading.emphasis}</em>
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-3 text-fg-muted">
            {copy.intro}
          </motion.p>
        </div>
        {canChange && (
          <motion.div variants={fadeUp}>
            <Link to={newRolePath(base)} className={POST}>
              <Plus aria-hidden="true" className="size-4 shrink-0" />
              {copy.post}
            </Link>
          </motion.div>
        )}
      </div>
      {!canChange && (
        <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-sm font-semibold text-madder">
          {copy.readOnly}
        </motion.p>
      )}

      <motion.div variants={fadeUp}>
        <RoleFilters base={base} current={query.status} counts={counts} />

        {status === 'error' ? (
          <JobsMessage
            role="alert"
            heading={copy.loadFailed.heading}
            body={copy.loadFailed.body}
            action={{ label: copy.loadFailed.action, onClick: retry }}
          />
        ) : !current ? (
          <div role="status" className="grid min-h-64 place-items-center">
            <Knot size="lg" />
            <span className="sr-only">{copy.loading}</span>
          </div>
        ) : (
          <>
            <RoleList
              key={dataPath}
              org={org}
              initial={current}
              query={query}
              base={base}
              canChange={canChange}
              total={counts?.[query.status] ?? current.total}
              onCounts={(next) => setChanged({ path: dataPath, counts: next })}
              arrived={arrived}
              onArrivedShown={clearArrived}
            />
            <Pagination page={current.page} pages={current.pages} onChange={changePage} />
          </>
        )}
      </motion.div>
    </motion.div>
  )
}
