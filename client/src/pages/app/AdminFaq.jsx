import FaqEditor from '../../components/adminFaq/FaqEditor.jsx'
import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import PageLoader from '../../components/layout/PageLoader.jsx'
import { adminFaq } from '../../data/adminFaq.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { ADMIN_FAQ_API } from '../../lib/adminFaq.js'
import { itemHref } from '../../lib/appAreas.js'

/**
 * The staff FAQ screen at /admin/faq: it loads every question, hidden ones too, and a failed load
 * offers a retry. A lapsed session is refreshed, and the page then sends them to log in.
 */
export default function AdminFaq({ area, item }) {
  usePageMeta({ title: item.label })
  const { status, data, dataPath, retry } = useAccountApi(ADMIN_FAQ_API)

  if (status === 'error') {
    const copy = adminFaq.loadFailed
    return <JobsMessage as="h1" role="alert" heading={copy.heading} body={copy.body} action={{ label: copy.action, onClick: retry }} />
  }
  if (!data) return <PageLoader />
  return <FaqEditor key={dataPath} initialItems={data.items} base={itemHref(area, item)} />
}
