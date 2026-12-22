import { Mail } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useState } from 'react'
import JobsMessage from '../../components/jobs/JobsMessage.jsx'
import PageLoader from '../../components/layout/PageLoader.jsx'
import { FOCUS_RING } from '../../components/forms/fieldStyles.js'
import DetailsCard from '../../components/settings/DetailsCard.jsx'
import DeviceList from '../../components/settings/DeviceList.jsx'
import PasswordForm from '../../components/settings/PasswordForm.jsx'
import PasswordLink from '../../components/settings/PasswordLink.jsx'
import SettingsCard from '../../components/settings/SettingsCard.jsx'
import { settings } from '../../data/settings.js'
import { site } from '../../data/site.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import usePageMeta from '../../hooks/usePageMeta.js'
import { getJson } from '../../lib/api.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import { SECURITY_API } from '../../lib/settings.js'
import useSession from '../../session/useSession.js'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const LINK = `inline-flex items-center gap-2 rounded-sm font-semibold text-accent-ink underline decoration-1 underline-offset-4 hover:decoration-2 ${FOCUS_RING}`

/**
 * Account settings at /app/settings, /org/settings and /admin/settings (docs/MVP_SPEC.md, 6.1
 * and 8.2): the name and email, the password (or, for a Google account without one, a link to
 * set it), the devices signed in with "Sign out everywhere", and a note on the person's data.
 * The details come from the session; how the account signs in and where from GET /me/security.
 */
export default function AccountSettings({ item }) {
  usePageMeta({ title: item.label })
  const { user } = useSession()
  const security = useAccountApi(SECURITY_API)
  // The devices as they are after a change here, once there has been one.
  const [sessions, setSessions] = useState(null)

  // A new password may have signed out the other devices, and this one has a new session.
  const reloadDevices = useCallback(async () => {
    try {
      setSessions((await getJson(SECURITY_API)).sessions)
    } catch {
      // The list stays as it was; reloading the page shows the rest.
    }
  }, [])

  if (security.status === 'loading') return <PageLoader />
  if (security.status === 'error') {
    const copy = settings.loadFailed
    return (
      <JobsMessage as="h1" role="alert" heading={copy.heading} body={copy.body} action={{ label: copy.action, onClick: security.retry }} />
    )
  }

  const { password } = security.data

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {settings.eyebrow}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {settings.heading.lead} <em>{settings.heading.emphasis}</em>
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-fg-muted">
        {settings.intro}
      </motion.p>

      <motion.div variants={fadeUp} className="mt-8 grid max-w-3xl items-start gap-6 xl:max-w-none xl:grid-cols-2">
        <div className="grid gap-6">
          <DetailsCard user={user} />
          <SettingsCard heading={settings.password.heading} intro={password ? settings.password.intro : null}>
            {password ? <PasswordForm email={user.email} onChanged={reloadDevices} /> : <PasswordLink email={user.email} />}
          </SettingsCard>
        </div>
        <div className="grid gap-6">
          <DeviceList sessions={sessions ?? security.data.sessions} onChange={setSessions} />
          <SettingsCard heading={settings.data.heading}>
            <p className="text-fg-muted">{settings.data.body}</p>
            <a href={`mailto:${site.email}`} className={`mt-4 ${LINK}`}>
              <Mail aria-hidden="true" className="size-4 shrink-0" />
              <span className="break-all">{site.email}</span>
            </a>
          </SettingsCard>
        </div>
      </motion.div>
    </motion.div>
  )
}
