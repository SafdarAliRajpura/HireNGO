import { ArrowLeft } from 'lucide-react'
import { useLocation, useParams } from 'react-router'
import JobsMessage from '../components/jobs/JobsMessage.jsx'
import PageLoader from '../components/layout/PageLoader.jsx'
import NgoProfileView from '../components/ngos/NgoProfileView.jsx'
import ThreadLink from '../components/transitions/ThreadLink.jsx'
import { ngoProfile as copy } from '../data/ngos.js'
import useApi from '../hooks/useApi.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { NGOS_PATH, directoryReturn, ngoApiPath } from '../lib/ngoDirectory.js'

const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/** A verified NGO's public profile at /ngos/:slug: what it does, what HireNGO checked and its open roles. */
export default function NgoProfile() {
  const { slug } = useParams()
  const { state } = useLocation()
  const { status, data, error, retry } = useApi(ngoApiPath(slug))
  // While another NGO loads, the last one's data is stale, not current.
  const current = data?.ngo?.slug === slug && status !== 'error' ? data : null
  const notFound = status === 'error' && error?.status === 404

  let meta = {}
  if (current) meta = { title: current.ngo.name, description: current.ngo.mission || current.ngo.description }
  else if (notFound) meta = copy.notFound.meta
  usePageMeta(meta)

  // Back to the directory with the same search and filters, when the visitor came from there.
  const backLink = (
    <ThreadLink
      to={`${NGOS_PATH}${directoryReturn(state?.from)}`}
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
            action={{ label: copy.notFound.action, to: NGOS_PATH }}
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

  return <NgoProfileView key={current.ngo.slug} ngo={current.ngo} roles={current.roles} backLink={backLink} />
}
