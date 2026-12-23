import { motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import RoleQueueRow from '../../components/adminRoles/RoleQueueRow.jsx'
import QueueTabs from '../../components/adminVerifications/QueueTabs.jsx'
import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import Pagination from '../../components/jobs/Pagination.jsx'
import Knot from '../../components/thread/Knot.jsx'
import { adminRoles } from '../../data/adminRoles.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { ROLE_REVIEW_QUEUES, roleQueueApiPath, roleQueueFrom, roleQueueSearch } from '../../lib/adminRoles.js'
import { itemHref } from '../../lib/appAreas.js'
import { fadeUp, stagger } from '../../lib/motion.js'

const copy = adminRoles.queue
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const searchOf = (queue) => roleQueueSearch({ queue })

/**
 * The role review queues at /admin/opportunities (docs/MVP_SPEC.md, C4): roles the scam checks
 * held back, oldest first, and those approved, sent back or removed, latest decision first.
 * ?queue= picks the queue and ?page= the page. Each role opens its review.
 */
export default function AdminOpportunities({ area, item }) {
  usePageMeta({ title: item.label })
  const [searchParams, setSearchParams] = useSearchParams()
  const queue = roleQueueFrom(searchParams)
  const path = roleQueueApiPath(queue)
  const { status, data, dataPath, retry } = useAccountApi(path)
  const base = itemHref(area, item)
  // The sizes stay on the tabs while another queue loads.
  const counts = data?.counts ?? null
  const current = dataPath === path ? data : null
  // Ages are measured from when the page opened.
  const [now] = useState(() => new Date())

  function changePage(page) {
    setSearchParams(new URLSearchParams(roleQueueSearch({ ...queue, page }).slice(1)))
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {copy.eyebrow}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {copy.heading.lead} <em>{copy.heading.emphasis}</em>
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-fg-muted">
        {copy.intro}
      </motion.p>

      <motion.div variants={fadeUp}>
        <QueueTabs
          base={base}
          current={queue.queue}
          counts={counts}
          queues={ROLE_REVIEW_QUEUES}
          labels={copy.tabs}
          label={copy.tabsLabel}
          searchOf={searchOf}
        />

        {status === 'error' ? (
          <JobsMessage role="alert" heading={copy.loadFailed.heading} body={copy.loadFailed.body} action={{ label: copy.loadFailed.action, onClick: retry }} />
        ) : !current ? (
          <div role="status" className="grid min-h-64 place-items-center">
            <Knot size="lg" />
            <span className="sr-only">{copy.loading}</span>
          </div>
        ) : current.items.length === 0 ? (
          <JobsMessage heading={copy.empty[queue.queue].heading} body={copy.empty[queue.queue].body} />
        ) : (
          <>
            <ul className="mt-6 space-y-3">
              {current.items.map((role) => (
                <RoleQueueRow key={role.id} item={role} href={`${base}/${role.id}`} now={now} />
              ))}
            </ul>
            <Pagination page={current.page} pages={current.pages} onChange={changePage} />
          </>
        )}
      </motion.div>
    </motion.div>
  )
}
