import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import PageLoader from '../../components/layout/PageLoader.jsx'
import RoleWizard from '../../components/roleWizard/RoleWizard.jsx'
import { orgOpportunities } from '../../data/orgOpportunities.js'
import { roleWizard } from '../../data/roleWizard.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { NGO_ONBOARDING_PATH } from '../../lib/account.js'
import { itemHref } from '../../lib/appAreas.js'
import { MY_ORGANIZATION_API } from '../../lib/ngoOrganization.js'

/**
 * The posting wizard's page, at /org/opportunities/new and /org/opportunities/:id/edit
 * (docs/MVP_SPEC.md, B6). It loads the account's organization, then the wizard. When a new
 * draft is first saved the address becomes its edit page; the wizard stays as it is, since
 * `created` remembers which wizard made it, and the page keeps its scroll and focus (sameView).
 * Any other change of address starts a fresh wizard.
 */
export default function NgoRoleEditor({ area, item }) {
  const { id = null } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [created, setCreated] = useState(() => new Map()) // new role id → the key of the wizard that made it
  usePageMeta({ title: id ? roleWizard.meta.edit : roleWizard.meta.new })
  const { status, data, retry } = useAccountApi(MY_ORGANIZATION_API)

  if (status === 'loading') return <PageLoader />
  if (status === 'error') {
    const copy = orgOpportunities.loadFailed
    return <JobsMessage as="h1" role="alert" heading={copy.heading} body={copy.body} action={{ label: copy.action, onClick: retry }} />
  }
  if (!data.organization) {
    const copy = orgOpportunities.none
    return <JobsMessage as="h1" heading={copy.heading} body={copy.body} action={{ label: copy.action, to: NGO_ONBOARDING_PATH }} />
  }

  const base = itemHref(area, item)
  const wizardKey = id ? (created.get(id) ?? id) : `new-${location.key}`

  return (
    <RoleWizard
      key={wizardKey}
      org={data.organization}
      roleId={id}
      base={base}
      onCreated={(newId) => {
        setCreated((current) => new Map(current).set(newId, wizardKey))
        navigate(`${base}/${newId}/edit`, { replace: true, state: { sameView: true } })
      }}
    />
  )
}
