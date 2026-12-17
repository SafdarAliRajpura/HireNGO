import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import { appShell } from '../../data/appAreas.js'
import usePageMeta from '../../hooks/usePageMeta.js'

/** An unknown address inside a signed-in area: a loose thread and a way back to the area's home. */
export default function AreaNotFound({ area }) {
  const copy = appShell.notFound
  usePageMeta(copy.meta)

  return (
    <JobsMessage as="h1" heading={copy.heading} body={copy.body} action={{ label: copy.action, to: area.base }} />
  )
}
