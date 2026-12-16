import LegalPage from '../components/legal/LegalPage.jsx'
import { privacy } from '../data/legal/privacy.js'
import { pages } from '../data/pages.js'
import usePageMeta from '../hooks/usePageMeta.js'

/** Privacy Policy: a placeholder policy on the shared legal layout. */
export default function Privacy() {
  usePageMeta(pages.privacy.meta)

  return <LegalPage {...privacy} />
}
