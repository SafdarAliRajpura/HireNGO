import { motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { areaRoots } from '../../data/areaRoots.js'
import { ngoOnboarding } from '../../data/ngoOnboarding.js'
import useScrollTo from '../../hooks/useScrollTo.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import {
  EDITABLE_VERIFICATION,
  documentProblem,
  logoProblem,
  ngoStartingStep,
  orgDraftFrom,
  removeDocument,
  removeLogo,
  requestFailure,
  saveOrganization,
  saveVerification,
  submitVerification,
  uploadDocument,
  uploadLogo,
  validateOrganization,
  validateVerification,
} from '../../lib/ngoOrganization.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import OnboardingProgress from '../onboarding/OnboardingProgress.jsx'
import Knot from '../thread/Knot.jsx'
import FirstRoleStep from './FirstRoleStep.jsx'
import NgoStepActions from './NgoStepActions.jsx'
import OrganizationStep from './OrganizationStep.jsx'
import VerificationStep from './VerificationStep.jsx'

const { steps, actions } = ngoOnboarding
const documentsCopy = steps[1].documents
// The fields of each step in page order, which the error summary follows.
const ORG_FIELDS = ['name', 'legalType', 'causes', 'description', 'website', 'logo', 'city', 'state', 'foundedYear', 'email', 'phone']
const VERIFICATION_FIELDS = ['darpanId', 'registrationNumber', 'documents']
const FIELDS = [...ORG_FIELDS, ...VERIFICATION_FIELDS]
const NO_LOGO_CHANGE = { file: null, remove: false }

const detailsFrom = (org) => ({
  darpanId: org?.verification.darpanId ?? '',
  registrationNumber: org?.verification.registrationNumber ?? '',
})

/**
 * The three NGO onboarding steps. Continue on the first makes the organization (or saves it)
 * along with its logo. The second saves the verification details for later or submits them for
 * review; documents upload as soon as they are chosen. Once submitted, the details are shown
 * locked until the review ends. The third looks ahead to posting roles and opens /org.
 * Each new step moves focus to its heading. ?step=verification opens that step first, once the
 * organization exists.
 */
export default function NgoOnboardingSteps({ organization }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const scrollTo = useScrollTo()
  const { refresh } = useSession()
  const baseId = useId()
  const ids = Object.fromEntries(FIELDS.map((field) => [field, `${baseId}-${field}`]))
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const focusHeading = useRef(false)
  const focusUpload = useRef(false)

  const [org, setOrg] = useState(organization)
  const [index, setIndex] = useState(() => ngoStartingStep(searchParams.get('step'), Boolean(organization)))
  const [draft, setDraft] = useState(() => orgDraftFrom(organization))
  // A logo chosen but not sent yet, or the saved logo marked for removal.
  const [logo, setLogo] = useState(NO_LOGO_CHANGE)
  const [details, setDetails] = useState(() => detailsFrom(organization))
  const [errors, setErrors] = useState({})
  // Problems with a file just chosen: shown beside its field only, not in the summary.
  const [pickErrors, setPickErrors] = useState({})
  const [failure, setFailure] = useState(null) // a message about no field in particular
  // 'next', 'later' or 'submit' while a step saves; 'upload' or 'remove' while a document does.
  const [busy, setBusy] = useState(null)
  // Counts failed attempts; each one moves focus to the error summary.
  const [failedAttempts, setFailedAttempts] = useState(0)
  // Read out by screen readers after a document is added or removed, or a file is refused.
  const [announcement, setAnnouncement] = useState('')

  const step = steps[index]
  const editable = !org || EDITABLE_VERIFICATION.includes(org.verification.status)

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  useEffect(() => {
    if (!focusHeading.current) return
    focusHeading.current = false
    scrollTo('top', { immediate: true })
    headingRef.current?.focus({ preventScroll: true })
  }, [index, scrollTo])

  useEffect(() => {
    if (!focusUpload.current) return
    focusUpload.current = false
    document.getElementById(ids.documents)?.focus()
  }, [org, ids.documents])

  const summary = [
    ...Object.entries(errors)
      .sort(([a], [b]) => FIELDS.indexOf(a) - FIELDS.indexOf(b))
      .map(([field, message]) => ({ id: ids[field], message })),
    ...(failure ? [{ message: failure }] : []),
  ]
  // A file refused just now is the newest problem, so its message shows.
  const fieldErrors = { ...errors, ...pickErrors }

  function goTo(nextIndex) {
    setErrors({})
    setPickErrors({})
    setFailure(null)
    setAnnouncement('')
    focusHeading.current = true
    setIndex(nextIndex)
  }

  function clearError(field) {
    setErrors((current) => {
      if (!current[field]) return current
      const rest = { ...current }
      delete rest[field]
      return rest
    })
    setPickErrors((current) => {
      if (!current[field]) return current
      const rest = { ...current }
      delete rest[field]
      return rest
    })
  }

  function changeDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value }))
    // An inline error goes as soon as they start fixing it.
    clearError(field)
  }

  function changeDetails(field, value) {
    setDetails((current) => ({ ...current, [field]: value }))
    clearError(field)
  }

  function fail(fields, message) {
    setErrors(fields)
    setPickErrors({})
    setFailure(message)
    setFailedAttempts((count) => count + 1)
  }

  function refuseFile(field, message) {
    setPickErrors((current) => ({ ...current, [field]: message }))
    setAnnouncement(message)
  }

  /** Runs a request; a lapsed session is refreshed, and the page then sends them to log in. */
  async function attempt(action, run, onError) {
    setBusy(action)
    try {
      return await run()
    } catch (error) {
      if (error.status === 401) refresh()
      else onError(error)
      return null
    } finally {
      setBusy(null)
    }
  }

  function pickLogo(file) {
    const problem = logoProblem(file)
    if (problem) {
      refuseFile('logo', problem)
      return
    }
    clearError('logo')
    setLogo({ file, remove: false })
  }

  function dropLogo() {
    clearError('logo')
    setLogo({ file: null, remove: Boolean(org?.logo) })
  }

  async function saveOrganizationStep() {
    const problems = validateOrganization(draft)
    if (Object.keys(problems).length > 0) {
      fail(problems, null)
      return
    }
    setFailure(null)
    let stage = 'details'
    await attempt(
      'next',
      async () => {
        let saved = await saveOrganization(org, draft)
        setOrg(saved)
        setDraft(orgDraftFrom(saved))
        stage = 'logo'
        if (logo.file) saved = await uploadLogo(saved, logo.file)
        else if (logo.remove && saved.logo) saved = await removeLogo(saved)
        setOrg(saved)
        setLogo(NO_LOGO_CHANGE)
        goTo(index + 1)
      },
      (error) => {
        // The organization is saved by now, so trying again sends only the logo once more.
        if (stage === 'logo') {
          fail({ logo: requestFailure(error, []).message }, null)
          return
        }
        const { fields, message } = requestFailure(error, ORG_FIELDS)
        fail(fields, message)
      },
    )
  }

  async function saveVerificationStep(submitting) {
    const problems = validateVerification({ ...details, documents: org.verification.documents }, { submitting })
    if (Object.keys(problems).length > 0) {
      fail(problems, null)
      return
    }
    setFailure(null)
    await attempt(
      submitting ? 'submit' : 'later',
      async () => {
        let saved = await saveVerification(org, details)
        setOrg(saved)
        if (submitting) {
          saved = await submitVerification(saved)
          setOrg(saved)
        }
        setDetails(detailsFrom(saved))
        goTo(index + 1)
      },
      (error) => {
        const { fields, message } = requestFailure(error, VERIFICATION_FIELDS)
        fail(fields, message)
      },
    )
  }

  async function addDocument(kind, file) {
    if (busy) return
    const problem = documentProblem(file)
    if (problem) {
      refuseFile('documents', problem)
      return
    }
    clearError('documents')
    await attempt(
      'upload',
      async () => {
        setOrg(await uploadDocument(org, kind, file))
        setAnnouncement(documentsCopy.uploaded(file.name))
      },
      (error) => refuseFile('documents', requestFailure(error, []).message),
    )
  }

  async function dropDocument(item) {
    if (busy) return
    clearError('documents')
    await attempt(
      'remove',
      async () => {
        // Its Remove button goes, so focus moves to the upload.
        focusUpload.current = true
        setOrg(await removeDocument(org, item.file.id))
        setAnnouncement(documentsCopy.removed(item.file.name))
      },
      (error) => {
        focusUpload.current = false
        refuseFile('documents', requestFailure(error, []).message)
      },
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    if (step.id === 'organization') await saveOrganizationStep()
    else if (step.id === 'verification' && editable) await saveVerificationStep(true)
    else if (step.id === 'verification') goTo(index + 1)
    else navigate(areaRoots.ngo)
  }

  const headingId = `${baseId}-heading`
  const back = index > 0 ? () => goTo(index - 1) : null

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-16 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <OnboardingProgress steps={steps} current={index} />

        <motion.div key={step.id} variants={stagger} initial="hidden" animate="visible" className="mt-10">
          <motion.p
            variants={fadeUp}
            className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase"
          >
            <Knot size="sm" />
            {ngoOnboarding.eyebrow} · {ngoOnboarding.step} {index + 1} {ngoOnboarding.of} {steps.length}
          </motion.p>
          <motion.h1
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            variants={fadeUp}
            className="mt-4 text-[clamp(2.25rem,5vw,3.25rem)] leading-tight text-balance focus:outline-none"
          >
            {step.heading.lead} <em>{step.heading.emphasis}</em>
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-3 text-fg-muted">
            {step.intro}
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mt-8 rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
          >
            <ErrorSummary ref={summaryRef} errors={summary} className="mb-6" />
            <p role="status" className="sr-only">
              {announcement}
            </p>
            <form noValidate aria-labelledby={headingId} onSubmit={handleSubmit}>
              {step.id === 'organization' && (
                <OrganizationStep
                  copy={step}
                  ids={ids}
                  draft={draft}
                  onChange={changeDraft}
                  errors={fieldErrors}
                  savedLogo={org?.logo ?? null}
                  logo={logo}
                  onPickLogo={pickLogo}
                  onRemoveLogo={dropLogo}
                />
              )}
              {step.id === 'verification' && (
                <VerificationStep
                  copy={step}
                  ids={ids}
                  verification={org.verification}
                  details={details}
                  onChange={changeDetails}
                  errors={fieldErrors}
                  busy={busy}
                  onUpload={addDocument}
                  onRemove={dropDocument}
                />
              )}
              {step.id === 'first-role' && <FirstRoleStep copy={step} />}

              <NgoStepActions onBack={back}>
                {step.id === 'verification' && editable && (
                  <Button
                    variant="quiet"
                    loading={busy === 'later'}
                    loadingLabel={actions.saving}
                    onClick={() => !busy && saveVerificationStep(false)}
                    className="w-full sm:w-auto"
                  >
                    {actions.saveForLater}
                  </Button>
                )}
                <Button
                  type="submit"
                  loading={busy === 'next' || busy === 'submit'}
                  loadingLabel={busy === 'submit' ? actions.submitting : actions.saving}
                  className="w-full sm:w-auto"
                >
                  {step.id === 'verification' && editable
                    ? actions.submit
                    : step.id === 'first-role'
                      ? actions.finish
                      : actions.next}
                </Button>
              </NgoStepActions>
            </form>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
