import { motion } from 'motion/react'
import { useId } from 'react'
import JobCard from '../../components/jobs/JobCard.jsx'
import JobCardSkeleton from '../../components/jobs/JobCardSkeleton.jsx'
import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import SavedRoleRow from '../../components/saved/SavedRoleRow.jsx'
import { savedRoles } from '../../data/savedRoles.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import { SAVED_API, groupSaved } from '../../lib/savedRoles.js'
import useSavedRoles from '../../saved/useSavedRoles.js'

const copy = savedRoles.page
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
// The workroom's side rail leaves less room than /jobs, so three cards fit only from xl.
const GRID = 'grid gap-6 sm:grid-cols-2 xl:grid-cols-3'
const SECTION_HEADING = 'text-[clamp(1.5rem,2.5vw,1.875rem)] leading-tight'
const SKELETONS = [0, 1, 2]

/**
 * The saved roles at /app/saved (docs/MVP_SPEC.md, T-12 and 6.2): the roles still open as
 * cards, latest saved first, then those that closed or have no page right now, each with a
 * button to remove it. A role unsaved here leaves the page at once.
 */
export default function TalentSaved({ area, item }) {
  usePageMeta({ title: item.label })
  const { status, data, retry } = useAccountApi(SAVED_API)
  const saved = useSavedRoles()
  const openId = useId()
  const closedId = useId()

  // Until the save buttons' list has loaded, everything the page loaded counts as saved.
  const isSaved = (id) => saved.status !== 'ready' || saved.isSaved(id)
  const groups = status === 'success' ? groupSaved(data.items, isSaved) : null
  const total = groups ? groups.open.length + groups.closed.length : 0

  let body
  if (status === 'error') {
    body = (
      <JobsMessage
        role="alert"
        heading={copy.loadFailed.heading}
        body={copy.loadFailed.body}
        action={{ label: copy.loadFailed.action, onClick: retry }}
      />
    )
  } else if (status === 'loading') {
    body = (
      <>
        <p className="sr-only">{copy.loading}</p>
        <ul className={`${GRID} mt-10`}>
          {SKELETONS.map((key) => (
            <li key={key} className={key === 2 ? 'sm:max-xl:hidden' : undefined}>
              <JobCardSkeleton />
            </li>
          ))}
        </ul>
      </>
    )
  } else if (total === 0) {
    body = (
      <div className="mt-10 rounded-3xl border border-dashed border-border px-4">
        <JobsMessage heading={copy.empty.heading} body={copy.empty.body} action={{ label: copy.empty.action, to: '/jobs' }} />
      </div>
    )
  } else {
    body = (
      <>
        {groups.open.length > 0 && (
          <section aria-labelledby={openId} className="mt-10">
            <h2 id={openId} className={SECTION_HEADING}>
              {copy.open}
            </h2>
            <motion.ul variants={stagger} initial="hidden" animate="visible" className={`${GRID} mt-6`}>
              {groups.open.map((role) => (
                <motion.li key={role._id} variants={fadeUp}>
                  <JobCard job={role} />
                </motion.li>
              ))}
            </motion.ul>
          </section>
        )}
        {groups.closed.length > 0 && (
          <section aria-labelledby={closedId} className="mt-12 md:mt-16">
            <h2 id={closedId} className={SECTION_HEADING}>
              {copy.closed.heading}
            </h2>
            <p className="mt-2 max-w-2xl text-fg-muted">{copy.closed.intro}</p>
            <ul className="mt-6 grid gap-4">
              {groups.closed.map((role) => (
                <li key={role._id}>
                  <SavedRoleRow item={role} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </>
    )
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible" aria-busy={status === 'loading'}>
      <motion.p variants={fadeUp} className={EYEBROW}>
        {area.navLabel}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {copy.heading.lead} <em>{copy.heading.emphasis}</em>
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-fg-muted">
        {copy.intro}
      </motion.p>
      {status === 'success' && total > 0 && (
        <motion.p variants={fadeUp} className="mt-2 text-sm font-semibold text-fg-muted">
          {copy.count(total, data.limit)}
        </motion.p>
      )}
      {body}
    </motion.div>
  )
}
