import { CircleCheck, LogIn } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import Button from '../components/forms/Button.jsx'
import ErrorSummary from '../components/forms/ErrorSummary.jsx'
import PasswordField from '../components/forms/PasswordField.jsx'
import TextField from '../components/forms/TextField.jsx'
import Knot from '../components/thread/Knot.jsx'
import ButtonLink from '../components/ui/ButtonLink.jsx'
import { login } from '../data/login.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { sendJson } from '../lib/api.js'
import { homeFor } from '../lib/appAreas.js'
import { loginFailure, validateLogin } from '../lib/loginForm.js'
import { fadeUp, stagger } from '../lib/motion.js'
import { safeNextPath } from '../lib/nextPath.js'
import useSession from '../session/useSession.js'

/**
 * /login: email and password. On success it goes to the `?next=` path when that is a page on
 * this site, otherwise to the account's own area. Someone already signed in goes straight there.
 */
export default function Login() {
  usePageMeta(login.meta)
  const session = useSession()
  const location = useLocation()
  const [params] = useSearchParams()
  const next = safeNextPath(params.get('next'))

  const emailId = useId()
  const passwordId = useId()
  const summaryRef = useRef(null)
  const [values, setValues] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [failure, setFailure] = useState(null) // { message, field? } from the server
  const [submitting, setSubmitting] = useState(false)
  // Counts failed attempts; each one moves focus to the error summary.
  const [failedAttempts, setFailedAttempts] = useState(0)

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  if (session.status === 'signedIn') {
    return <Navigate to={next ?? homeFor(session.user.accountType)} replace />
  }

  const ids = { email: emailId, password: passwordId }
  const summary = [
    ...Object.entries(fieldErrors).map(([field, message]) => ({ id: ids[field], message })),
    ...(failure ? [{ id: failure.field ? ids[failure.field] : undefined, message: failure.message }] : []),
  ]
  const showSignedOut = location.state?.signedOut && failedAttempts === 0

  const update = (field) => (event) => {
    const { value } = event.target
    setValues((current) => ({ ...current, [field]: value }))
    // An inline error goes as soon as they start fixing it.
    if (fieldErrors[field]) {
      setFieldErrors((current) => {
        const rest = { ...current }
        delete rest[field]
        return rest
      })
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const errors = validateLogin(values)
    setFieldErrors(errors)
    setFailure(null)
    if (Object.keys(errors).length > 0) {
      setFailedAttempts((count) => count + 1)
      return
    }

    setSubmitting(true)
    try {
      const result = await sendJson('/auth/sign-in/email', { email: values.email.trim(), password: values.password })
      if (result?.twoFactorRedirect) {
        setFailure({ message: login.errors.twoFactor })
        setFailedAttempts((count) => count + 1)
        return
      }
      // Once the session says signed in, this page redirects (see above).
      const state = await session.refresh()
      if (state.status !== 'signedIn') {
        setFailure({ message: login.errors.unknown })
        setFailedAttempts((count) => count + 1)
      }
    } catch (error) {
      setFailure(loginFailure(error))
      setFailedAttempts((count) => count + 1)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-20 lg:px-8">
      <motion.div variants={stagger} initial="hidden" animate="visible" className="mx-auto max-w-md">
        <motion.p
          variants={fadeUp}
          className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase"
        >
          <Knot size="sm" />
          {login.eyebrow}
        </motion.p>
        <motion.h1 variants={fadeUp} className="mt-4 text-[clamp(2.25rem,5vw,3.25rem)] leading-tight text-balance">
          {login.heading.lead} <em>{login.heading.emphasis}</em>
        </motion.h1>
        <motion.p variants={fadeUp} className="mt-3 text-fg-muted">
          {login.intro}
        </motion.p>

        <motion.div
          variants={fadeUp}
          className="mt-8 rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
        >
          <div>
            {showSignedOut && (
              <p role="status" className="mb-6 flex items-center gap-2 rounded-2xl bg-bg px-4 py-3 text-sm font-semibold text-leaf">
                <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
                {login.signedOut}
              </p>
            )}
            <ErrorSummary ref={summaryRef} errors={summary} className="mb-6" />

            <form noValidate onSubmit={handleSubmit} className="space-y-5">
              <TextField
                id={emailId}
                label={login.fields.email.label}
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={values.email}
                onChange={update('email')}
                error={fieldErrors.email}
              />
              <PasswordField
                id={passwordId}
                label={login.fields.password.label}
                name="password"
                autoComplete="current-password"
                required
                value={values.password}
                onChange={update('password')}
                error={fieldErrors.password}
              />
              <Button
                type="submit"
                icon={LogIn}
                loading={submitting}
                loadingLabel={login.submitting}
                className="w-full"
              >
                {login.submit}
              </Button>
            </form>
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-fg-muted">{login.newHere}</p>
          <ButtonLink to="/jobs" variant="secondary" className="shrink-0">
            {login.browse}
          </ButtonLink>
        </motion.div>
      </motion.div>
    </section>
  )
}
