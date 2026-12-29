import { MotionConfig } from 'motion/react'
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import ShellLoader from './components/app/ShellLoader.jsx'
import Layout from './components/layout/Layout.jsx'
import { areaRoots } from './data/areaRoots.js'
import { site } from './data/site.js'
import Home from './pages/Home.jsx'
import SavedRolesProvider from './saved/SavedRolesProvider.jsx'
import SessionProvider from './session/SessionProvider.jsx'

// Home loads with the app; the other pages load on first visit.
// Their Suspense fallback (a pulsing knot) lives in Layout, around the Outlet.
const About = lazy(() => import('./pages/About.jsx'))
const Jobs = lazy(() => import('./pages/Jobs.jsx'))
const JobDetail = lazy(() => import('./pages/JobDetail.jsx'))
const Internships = lazy(() => import('./pages/Internships.jsx'))
const Fellowships = lazy(() => import('./pages/Fellowships.jsx'))
const Ngos = lazy(() => import('./pages/Ngos.jsx'))
const NgoProfile = lazy(() => import('./pages/NgoProfile.jsx'))
const Faq = lazy(() => import('./pages/Faq.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const Terms = lazy(() => import('./pages/Terms.jsx'))
const Privacy = lazy(() => import('./pages/Privacy.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Signup = lazy(() => import('./pages/Signup.jsx'))
const VerifyEmail = lazy(() => import('./pages/VerifyEmail.jsx'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'))
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'))
const TalentOnboarding = lazy(() => import('./pages/TalentOnboarding.jsx'))
const NgoOnboarding = lazy(() => import('./pages/NgoOnboarding.jsx'))
const Welcome = lazy(() => import('./pages/Welcome.jsx'))
const Invite = lazy(() => import('./pages/Invite.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

// The signed-in areas (/app, /org, /admin) share one lazy shell with its own layout.
const AppShell = lazy(() => import('./components/app/AppShell.jsx'))

// Development only: every form component in each of its states. Production builds leave it out.
const FormKit = import.meta.env.DEV ? lazy(() => import('./pages/dev/FormKit.jsx')) : null

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SessionProvider>
        <SavedRolesProvider>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="jobs" element={<Jobs />} />
              <Route path="jobs/:slug" element={<JobDetail />} />
              <Route path="internships" element={<Internships />} />
              <Route path="internships/:slug" element={<JobDetail kind="internship" />} />
              <Route path="fellowships" element={<Fellowships />} />
              <Route path="fellowships/:slug" element={<JobDetail kind="fellowship" />} />
              <Route path="ngos" element={<Ngos />} />
              <Route path="ngos/:slug" element={<NgoProfile />} />
              <Route path="about" element={<About />} />
              <Route path="faq" element={<Faq />} />
              <Route path="contact" element={<Contact />} />
              <Route path="terms" element={<Terms />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="login" element={<Login />} />
              <Route path="signup" element={<Signup />} />
              <Route path="verify-email" element={<VerifyEmail />} />
              <Route path="welcome" element={<Welcome />} />
              <Route path="invite/:token" element={<Invite />} />
              <Route path="forgot-password" element={<ForgotPassword />} />
              <Route path="reset-password" element={<ResetPassword />} />
              <Route path="onboarding/talent" element={<TalentOnboarding />} />
              <Route path="onboarding/ngo" element={<NgoOnboarding />} />
              {FormKit && <Route path="dev/forms" element={<FormKit />} />}
              <Route path="*" element={<NotFound />} />
            </Route>
            {Object.entries(areaRoots).map(([areaId, root]) => (
              <Route
                key={areaId}
                path={`${root}/*`}
                element={
                  <Suspense fallback={<ShellLoader label={site.loading} />}>
                    <AppShell areaId={areaId} />
                  </Suspense>
                }
              />
            ))}
          </Routes>
        </SavedRolesProvider>
      </SessionProvider>
    </MotionConfig>
  )
}
