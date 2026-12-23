import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { talentHome } from '../../data/talentHome.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import { jobsQuery } from '../../lib/jobFilters.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import { RECOMMENDATIONS_API, rolesIntro } from '../../lib/talentHome.js'
import { sectionPath } from '../../lib/talentProfileEditor.js'
import JobCard from '../jobs/JobCard.jsx'
import JobCardSkeleton from '../jobs/JobCardSkeleton.jsx'
import JobsMessage from '../jobs/JobsMessage.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'

const copy = talentHome.roles
const SKELETONS = [0, 1, 2]
// The workroom's side rail leaves less room than /jobs, so three cards fit only from xl.
const GRID = 'grid gap-6 sm:grid-cols-2 xl:grid-cols-3'
const LINK =
  'inline-flex items-center gap-1.5 rounded-full font-semibold text-accent-ink underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * "Roles for you" on the talent home: up to six open roles in the person's causes and, when they
 * want only one kind, of that kind, newest first (GET /api/v1/me/recommendations). "See all"
 * opens /jobs with the same filters, and each card's back link returns there too.
 */
export default function RolesForYou() {
  const { status, data, retry } = useAccountApi(RECOMMENDATIONS_API)
  const headingId = useId()
  const loaded = status === 'success'
  const items = loaded ? data.items : []
  const query = loaded ? jobsQuery({ causes: data.filters.causes, type: data.filters.type }) : ''
  const noCauses = loaded && data.filters.causes.length === 0

  let body
  if (status === 'error') {
    body = (
      <JobsMessage
        as="h3"
        role="alert"
        heading={copy.error.heading}
        body={copy.error.body}
        action={{ label: copy.error.action, onClick: retry }}
      />
    )
  } else if (status === 'loading') {
    body = (
      <ul className={GRID}>
        {SKELETONS.map((key) => (
          <li key={key} className={key === 2 ? 'sm:max-xl:hidden' : undefined}>
            <JobCardSkeleton />
          </li>
        ))}
      </ul>
    )
  } else if (items.length === 0) {
    body = (
      <div className="rounded-3xl border border-dashed border-border px-4">
        <JobsMessage as="h3" heading={copy.empty.heading} body={copy.empty.body} action={{ label: copy.empty.action, to: '/jobs' }} />
      </div>
    )
  } else {
    body = (
      <motion.ul variants={stagger} initial="hidden" animate="visible" className={GRID}>
        {items.map((job) => (
          <motion.li key={job._id} variants={fadeUp}>
            <JobCard job={job} from={query} />
          </motion.li>
        ))}
      </motion.ul>
    )
  }

  return (
    <motion.section variants={fadeUp} aria-labelledby={headingId} aria-busy={status === 'loading'} className="mt-12 md:mt-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="max-w-2xl">
          <h2 id={headingId} className="text-[clamp(1.75rem,3vw,2.25rem)] leading-tight">
            {copy.heading.lead} <em>{copy.heading.emphasis}</em>
          </h2>
          {loaded && <p className="mt-2 text-fg-muted">{rolesIntro(data.filters)}</p>}
          {noCauses && (
            <p className="mt-1 text-fg-muted">
              {copy.pickCauses}{' '}
              <ThreadLink to={sectionPath('looking')} className={LINK}>
                {copy.pickCausesAction}
              </ThreadLink>
            </p>
          )}
          {status === 'loading' && <p className="sr-only">{copy.loading}</p>}
        </div>
        {items.length > 0 && (
          <ThreadLink to={`/jobs${query}`} aria-label={copy.seeAllLabel(data.total)} className={LINK}>
            {copy.seeAll(data.total)}
            <ArrowRight className="size-4" />
          </ThreadLink>
        )}
      </div>
      {body}
    </motion.section>
  )
}
