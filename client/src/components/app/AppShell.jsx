import { Route, Routes } from 'react-router'
import { appAreas } from '../../data/appAreas.js'
import AreaNotFound from '../../pages/app/AreaNotFound.jsx'
import AreaPage from '../../pages/app/AreaPage.jsx'
import AppLayout from './AppLayout.jsx'
import RequireAccount from './RequireAccount.jsx'

/**
 * One signed-in area (`areaId`: 'talent', 'ngo' or 'staff'), loaded lazily from App.jsx at
 * /app, /org or /admin. It checks the account, draws the workroom and routes the area's pages.
 * Each page is a placeholder until its phase builds it.
 */
export default function AppShell({ areaId }) {
  const area = appAreas.find((candidate) => candidate.id === areaId)
  const pages = area.nav.filter((item) => !item.to)

  return (
    <RequireAccount area={area}>
      <AppLayout area={area}>
        <Routes>
          {pages.map((item) =>
            item.path === '' ? (
              <Route key={item.id} index element={<AreaPage key={item.id} area={area} item={item} />} />
            ) : (
              <Route key={item.id} path={item.path} element={<AreaPage key={item.id} area={area} item={item} />} />
            ),
          )}
          <Route path="*" element={<AreaNotFound area={area} />} />
        </Routes>
      </AppLayout>
    </RequireAccount>
  )
}
