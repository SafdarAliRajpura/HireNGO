import { ArrowLeft } from 'lucide-react'
import { useLocation, useParams } from 'react-router'
import JobsMessage from '../components/jobs/JobsMessage.jsx'
import JobView from '../components/jobs/JobView.jsx'
import PageLoader from '../components/layout/PageLoader.jsx'
import ThreadLink from '../components/transitions/ThreadLink.jsx'
import { fellowshipDetail } from '../data/fellowships.js'
import { internshipDetail } from '../data/internships.js'
import { pages } from '../data/pages.js'
import useApi from '../hooks/useApi.js'
import usePageMeta from '../hooks/usePageMeta.js'

// Each listing's role pages: where the data comes from, where "back" goes and the copy that differs.
const KINDS = {
  job: { api: '/opportunities', list: '/jobs', copy: pages.jobDetail },
  internship: { api: '/internships', list: '/internships', copy: { ...pages.jobDetail, ...internshipDetail } },
  fellowship: { api: '/fellowships', list: '/fellowships', copy: { ...pages.jobDetail, ...fellowshipDetail } },
}
const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * A single role at /jobs/:slug, an internship at /internships/:slug (kind 'internship') or a
 * fellowship at /fellowships/:slug (kind 'fellowship'): what it involves, how to apply, the NGO
 * and similar roles.
 */
export default function JobDetail({ kind = 'job' }) {
  const { api, list, copy } = KINDS[kind] ?? KINDS.job
  const { slug } = useParams()
  const { state } = useLocation()
  const { status, data, error, retry } = useApi(`${api}/${encodeURIComponent(slug)}`)
  // While another role loads (say, from "More in"), the last one's data is stale, not current.
  const current = data?.opportunity?.slug === slug && status !== 'error' ? data : null
  const notFound = status === 'error' && error?.status === 404

  let meta = {}
  if (current) meta = { title: current.opportunity.title, description: current.opportunity.summary }
  else if (notFound) meta = copy.notFound.meta
  usePageMeta(meta)

  // Back to the listing with the same search and filters, when the reader came from there.
  const backTo = `${list}${typeof state?.from === 'string' && state.from.startsWith('?') ? state.from : ''}`
  const backLink = (
    <ThreadLink
      to={backTo}
      className={`inline-flex items-center gap-2 rounded-full py-1 text-sm font-semibold text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none ${FOCUS_RING}`}
    >
      <ArrowLeft className="size-4" />
      {copy.back}
    </ThreadLink>
  )

  if (status === 'error') {
    return (
      <div className={`${WRAPPER} py-12 md:py-16`}>
        {backLink}
        {notFound ? (
          <JobsMessage
            as="h1"
            heading={copy.notFound.heading}
            body={copy.notFound.body}
            action={{ label: copy.notFound.action, to: list }}
          />
        ) : (
          <JobsMessage
            as="h1"
            role="alert"
            heading={copy.error.heading}
            body={copy.error.body}
            action={{ label: copy.error.action, onClick: retry }}
          />
        )}
      </div>
    )
  }

  if (!current) return <PageLoader />

  return (
    <JobView key={current.opportunity.slug} job={current.opportunity} related={current.related} backLink={backLink} kind={kind} />
  )
}
