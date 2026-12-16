import { MotionConfig } from 'motion/react'
import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import Layout from './components/layout/Layout.jsx'
import Home from './pages/Home.jsx'

// Home loads with the app; the other pages load on first visit.
// Their Suspense fallback (a pulsing knot) lives in Layout, around the Outlet.
const About = lazy(() => import('./pages/About.jsx'))
const Jobs = lazy(() => import('./pages/Jobs.jsx'))
const JobDetail = lazy(() => import('./pages/JobDetail.jsx'))
const Terms = lazy(() => import('./pages/Terms.jsx'))
const Privacy = lazy(() => import('./pages/Privacy.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="jobs" element={<Jobs />} />
          <Route path="jobs/:slug" element={<JobDetail />} />
          <Route path="about" element={<About />} />
          <Route path="terms" element={<Terms />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </MotionConfig>
  )
}
