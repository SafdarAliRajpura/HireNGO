import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import { appAreas } from '../../data/appAreas.js'
import AreaNotFound from '../../pages/app/AreaNotFound.jsx'
import AreaPage from '../../pages/app/AreaPage.jsx'
import NgoHome from '../../pages/app/NgoHome.jsx'
import TalentHome from '../../pages/app/TalentHome.jsx'
import AppLayout from './AppLayout.jsx'
import RequireAccount from './RequireAccount.jsx'

// The profile editors, the verification pages, the roles page, saved roles, the admin pages and
// settings are large or opened less often, so each loads on its own.
const NgoProfile = lazy(() => import('../../pages/app/NgoProfile.jsx'))
const NgoVerification = lazy(() => import('../../pages/app/NgoVerification.jsx'))
const NgoTeam = lazy(() => import('../../pages/app/NgoTeam.jsx'))
const NgoOpportunities = lazy(() => import('../../pages/app/NgoOpportunities.jsx'))
const NgoRoleEditor = lazy(() => import('../../pages/app/NgoRoleEditor.jsx'))
const TalentProfile = lazy(() => import('../../pages/app/TalentProfile.jsx'))
const TalentSaved = lazy(() => import('../../pages/app/TalentSaved.jsx'))
const AdminVerifications = lazy(() => import('../../pages/app/AdminVerifications.jsx'))
const AdminVerification = lazy(() => import('../../pages/app/AdminVerification.jsx'))
const AdminOpportunities = lazy(() => import('../../pages/app/AdminOpportunities.jsx'))
const AdminOpportunity = lazy(() => import('../../pages/app/AdminOpportunity.jsx'))
const AdminFaq = lazy(() => import('../../pages/app/AdminFaq.jsx'))
const AdminContact = lazy(() => import('../../pages/app/AdminContact.jsx'))
const AccountSettings = lazy(() => import('../../pages/app/AccountSettings.jsx'))

// The pages that are built, by area and navigation item. The rest are placeholders (AreaPage).
const BUILT = {
  talent: { home: TalentHome, profile: TalentProfile, saved: TalentSaved, settings: AccountSettings },
  ngo: {
    overview: NgoHome,
    opportunities: NgoOpportunities,
    profile: NgoProfile,
    verification: NgoVerification,
    team: NgoTeam,
    settings: AccountSettings,
  },
  staff: {
    verifications: AdminVerifications,
    opportunities: AdminOpportunities,
    contact: AdminContact,
    faq: AdminFaq,
    settings: AccountSettings,
  },
}

// A page for one record under a navigation item, at its path plus /:id.
const DETAILS = {
  staff: { verifications: AdminVerification, opportunities: AdminOpportunity },
}

// More pages under a navigation item, at its path plus their own. Both of the posting wizard's
// addresses share one element, so the page stays put when a new draft moves to its edit address.
const EXTRAS = {
  ngo: {
    opportunities: [
      { path: 'new', key: 'role-editor', Page: NgoRoleEditor },
      { path: ':id/edit', key: 'role-editor', Page: NgoRoleEditor },
    ],
  },
}

/**
 * One signed-in area (`areaId`: 'talent', 'ngo' or 'staff'), loaded lazily from App.jsx at
 * /app, /org or /admin. It checks the account, draws the workroom and routes the area's pages.
 * Each page is a placeholder until its phase builds it (see BUILT).
 */
export default function AppShell({ areaId }) {
  const area = appAreas.find((candidate) => candidate.id === areaId)
  const pages = area.nav.filter((item) => !item.to)

  return (
    <RequireAccount area={area}>
      <AppLayout area={area}>
        <Routes>
          {pages.map((item) => {
            const Page = BUILT[area.id]?.[item.id] ?? AreaPage
            const element = <Page key={item.id} area={area} item={item} />
            return item.path === '' ? (
              <Route key={item.id} index element={element} />
            ) : (
              <Route key={item.id} path={item.path} element={element} />
            )
          })}
          {pages
            .filter((item) => DETAILS[area.id]?.[item.id])
            .map((item) => {
              const Detail = DETAILS[area.id][item.id]
              return (
                <Route key={`${item.id}-detail`} path={`${item.path}/:id`} element={<Detail area={area} item={item} />} />
              )
            })}
          {pages.flatMap((item) =>
            (EXTRAS[area.id]?.[item.id] ?? []).map(({ path, key, Page }) => (
              <Route
                key={`${item.id}-${path}`}
                path={`${item.path}/${path}`}
                element={<Page key={key} area={area} item={item} />}
              />
            )),
          )}
          <Route path="*" element={<AreaNotFound area={area} />} />
        </Routes>
      </AppLayout>
    </RequireAccount>
  )
}
