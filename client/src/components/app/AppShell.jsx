import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import { appAreas } from '../../data/appAreas.js'
import AreaNotFound from '../../pages/app/AreaNotFound.jsx'
import AreaPage from '../../pages/app/AreaPage.jsx'
import NgoHome from '../../pages/app/NgoHome.jsx'
import TalentHome from '../../pages/app/TalentHome.jsx'
import AppLayout from './AppLayout.jsx'
import RequireAccount from './RequireAccount.jsx'

// The profile editors are large and opened less often, so each loads on its own.
const NgoProfile = lazy(() => import('../../pages/app/NgoProfile.jsx'))
const TalentProfile = lazy(() => import('../../pages/app/TalentProfile.jsx'))

// The pages that are built, by area and navigation item. The rest are placeholders (AreaPage).
const BUILT = {
  talent: { home: TalentHome, profile: TalentProfile },
  ngo: { overview: NgoHome, profile: NgoProfile },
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
          <Route path="*" element={<AreaNotFound area={area} />} />
        </Routes>
      </AppLayout>
    </RequireAccount>
  )
}
