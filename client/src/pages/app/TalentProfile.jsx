import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import PageLoader from '../../components/layout/PageLoader.jsx'
import TalentProfileEditor from '../../components/talentProfile/TalentProfileEditor.jsx'
import { talentProfile } from '../../data/talentProfile.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { PROFILE_API } from '../../lib/talentProfile.js'

/**
 * The talent profile editor at /app/profile (docs/MVP_SPEC.md, A3). It loads the profile, which
 * is empty but still editable before onboarding; a failed load offers a retry. A lapsed session
 * is refreshed, and the page then sends them to log in.
 */
export default function TalentProfile({ item }) {
  usePageMeta({ title: item.label })
  const { status, data, retry } = useAccountApi(PROFILE_API)

  if (status === 'loading') return <PageLoader />
  if (status === 'error') {
    const copy = talentProfile.loadFailed
    return <JobsMessage as="h1" role="alert" heading={copy.heading} body={copy.body} action={{ label: copy.action, onClick: retry }} />
  }
  return <TalentProfileEditor initialProfile={data.profile} />
}
