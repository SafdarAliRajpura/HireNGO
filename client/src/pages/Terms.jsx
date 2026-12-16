import LegalPage from '../components/legal/LegalPage.jsx'
import { terms } from '../data/legal/terms.js'
import { pages } from '../data/pages.js'
import usePageMeta from '../hooks/usePageMeta.js'

/** Terms of Service: placeholder terms on the shared legal layout. */
export default function Terms() {
  usePageMeta(pages.terms.meta)

  return <LegalPage {...terms} />
}
