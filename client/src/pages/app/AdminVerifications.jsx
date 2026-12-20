import { motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import QueueRow from '../../components/adminVerifications/QueueRow.jsx'
import QueueTabs from '../../components/adminVerifications/QueueTabs.jsx'
import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import Pagination from '../../components/jobs/Pagination.jsx'
import Knot from '../../components/thread/Knot.jsx'
import { adminVerifications } from '../../data/adminVerifications.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { queueApiPath, queueFrom, queueSearch } from '../../lib/adminVerifications.js'
import { itemHref } from '../../lib/appAreas.js'
import { fadeUp, stagger } from '../../lib/motion.js'

const copy = adminVerifications.queue
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

/**
 * The verification queues at /admin/verifications (docs/MVP_SPEC.md, C3): NGOs waiting for a
 * decision, oldest first, and those verified or sent back, latest decision first. ?status=
 * picks the queue and ?page= the page. Each NGO opens its review.
 */
export default function AdminVerifications({ area, item }) {
  usePageMeta({ title: item.label })
  const [searchParams, setSearchParams] = useSearchParams()
  const queue = queueFrom(searchParams)
  const path = queueApiPath(queue)
  const { status, data, dataPath, retry } = useAccountApi(path)
  const base = itemHref(area, item)
  // The sizes stay on the tabs while another queue loads.
  const counts = data?.counts ?? null
  const current = dataPath === path ? data : null
  // Ages are measured from when the page opened.
  const [now] = useState(() => new Date())

  function changePage(page) {
    setSearchParams(new URLSearchParams(queueSearch({ ...queue, page }).slice(1)))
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
        <QueueTabs base={base} current={queue.status} counts={counts} />

        {status === 'error' ? (
          <JobsMessage role="alert" heading={copy.loadFailed.heading} body={copy.loadFailed.body} action={{ label: copy.loadFailed.action, onClick: retry }} />
        ) : !current ? (
          <div role="status" className="grid min-h-64 place-items-center">
            <Knot size="lg" />
            <span className="sr-only">{copy.loading}</span>
          </div>
        ) : current.items.length === 0 ? (
          <JobsMessage heading={copy.empty[queue.status].heading} body={copy.empty[queue.status].body} />
        ) : (
          <>
            <ul className="mt-6 space-y-3">
              {current.items.map((org) => (
                <QueueRow key={org.id} item={org} href={`${base}/${org.id}`} now={now} />
              ))}
            </ul>
            <Pagination page={current.page} pages={current.pages} onChange={changePage} />
          </>
        )}
      </motion.div>
    </motion.div>
  )
}
