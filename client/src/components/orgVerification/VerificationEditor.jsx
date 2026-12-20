import { BadgeCheck } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { ngoOnboarding } from '../../data/ngoOnboarding.js'
import { orgVerification } from '../../data/orgVerification.js'
import { badgeNames } from '../../data/verificationDecisions.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import {
  EDITABLE_VERIFICATION,
  ORG_ADMIN_ROLES,
  documentProblem,
  removeDocument,
  requestFailure,
  saveVerification,
  submitVerification,
  uploadDocument,
  validateVerification,
} from '../../lib/ngoOrganization.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import VerificationStep from '../ngoOnboarding/VerificationStep.jsx'

const stepCopy = ngoOnboarding.steps[1]
const { actions } = ngoOnboarding
const FIELDS = ['darpanId', 'registrationNumber', 'documents']
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

const detailsFrom = (org) => ({
  darpanId: org.verification.darpanId ?? '',
  registrationNumber: org.verification.registrationNumber ?? '',
})

/**
 * The verification page for an organization that exists. Before the details are sent, or after
 * a rejection, owners and admins fill in the Darpan ID and registration number, upload the
 * documents (each as soon as it is chosen), and save for later or submit for review. While the
 * review is pending, or once verified, everything is shown locked, with the badges once
 * verified. A recruiter sees it all read only.
 */
export default function VerificationEditor({ initialOrg, role }) {
  const { refresh } = useSession()
  const baseId = useId()
  const ids = Object.fromEntries(FIELDS.map((field) => [field, `${baseId}-${field}`]))
  const cardHeadingRef = useRef(null)
  const summaryRef = useRef(null)
  const focusUpload = useRef(false)
  const focusCard = useRef(false)

  const [org, setOrg] = useState(initialOrg)
  const [details, setDetails] = useState(() => detailsFrom(initialOrg))
  const [errors, setErrors] = useState({})
  const [pickErrors, setPickErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [busy, setBusy] = useState(null) // 'later', 'submit', 'upload' or 'remove'
  const [attempts, setAttempts] = useState(0)
  const [announcement, setAnnouncement] = useState('')

  const canEdit = ORG_ADMIN_ROLES.includes(role)
  const { status } = org.verification
  const editable = canEdit && EDITABLE_VERIFICATION.includes(status)

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  useEffect(() => {
    if (focusUpload.current) {
      focusUpload.current = false
      document.getElementById(ids.documents)?.focus()
    }
    if (focusCard.current) {
      focusCard.current = false
      cardHeadingRef.current?.focus()
    }
  }, [org, ids.documents])

  const summary = [
    ...Object.entries(errors)
      .sort(([a], [b]) => FIELDS.indexOf(a) - FIELDS.indexOf(b))
      .map(([field, message]) => ({ id: ids[field], message })),
    ...(failure ? [{ message: failure }] : []),
  ]

  function clearError(field) {
    const without = (current) => {
      if (!current[field]) return current
      const rest = { ...current }
      delete rest[field]
      return rest
    }
    setErrors(without)
    setPickErrors(without)
  }

  function changeDetails(field, value) {
    setDetails((current) => ({ ...current, [field]: value }))
    clearError(field)
  }

  function fail(fields, message) {
    setErrors(fields)
    setPickErrors({})
    setFailure(message)
    setAttempts((count) => count + 1)
  }

  function refuseFile(message) {
    setPickErrors((current) => ({ ...current, documents: message }))
    setAnnouncement(message)
  }

  /** Runs a request; a lapsed session is refreshed, and the page then sends them to log in. */
  async function attempt(action, run, onError) {
    setBusy(action)
    try {
      await run()
    } catch (error) {
      if (error.status === 401) refresh()
      else onError(error)
    } finally {
      setBusy(null)
    }
  }

  async function save(submitting) {
    if (busy) return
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
        if (submitting) {
          saved = await submitVerification(saved)
          focusCard.current = true
        }
        setOrg(saved)
        setDetails(detailsFrom(saved))
        setErrors({})
        setAnnouncement(submitting ? orgVerification.submitted : orgVerification.saved)
      },
      (error) => {
        const { fields, message } = requestFailure(error, FIELDS)
        fail(fields, message)
      },
    )
  }

  async function addDocument(kind, file) {
    if (busy) return
    const problem = documentProblem(file)
    if (problem) {
      refuseFile(problem)
      return
    }
    clearError('documents')
    await attempt(
      'upload',
      async () => {
        setOrg(await uploadDocument(org, kind, file))
        setAnnouncement(stepCopy.documents.uploaded(file.name))
      },
      (error) => refuseFile(requestFailure(error, []).message),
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
        setAnnouncement(stepCopy.documents.removed(item.file.name))
      },
      (error) => {
        focusUpload.current = false
        refuseFile(requestFailure(error, []).message)
      },
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (editable) save(true)
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {orgVerification.eyebrow}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {orgVerification.heading.lead} <em>{orgVerification.heading.emphasis}</em>
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-fg-muted">
        {orgVerification.intro}
      </motion.p>
      {!canEdit && (
        <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-sm text-fg-muted">
          {orgVerification.readOnly}
        </motion.p>
      )}

      <div className="mt-8 grid max-w-3xl gap-6">
        <motion.section
          variants={fadeUp}
          aria-labelledby={`${baseId}-card`}
          className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
        >
          <h2 id={`${baseId}-card`} ref={cardHeadingRef} tabIndex={-1} className="text-2xl leading-tight focus:outline-none">
            {orgVerification.cardHeading}
          </h2>
          <ErrorSummary ref={summaryRef} errors={summary} className="mt-6" />
          <p role="status" className="sr-only">
            {announcement}
          </p>
          <form noValidate aria-labelledby={`${baseId}-card`} onSubmit={handleSubmit} className="mt-6">
            <VerificationStep
              copy={stepCopy}
              ids={ids}
              verification={org.verification}
              details={details}
              onChange={changeDetails}
              errors={{ ...errors, ...pickErrors }}
              busy={busy}
              onUpload={addDocument}
              onRemove={dropDocument}
              readOnly={!canEdit}
            />
            {editable && (
              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-dashed border-border pt-6 sm:flex-row sm:justify-end">
                <Button
                  variant="quiet"
                  loading={busy === 'later'}
                  loadingLabel={actions.saving}
                  onClick={() => save(false)}
                  className="w-full sm:w-auto"
                >
                  {actions.saveForLater}
                </Button>
                <Button type="submit" loading={busy === 'submit'} loadingLabel={actions.submitting} className="w-full sm:w-auto">
                  {actions.submit}
                </Button>
              </div>
            )}
          </form>
        </motion.section>

        {status === 'verified' && (
          <motion.section
            variants={fadeUp}
            aria-labelledby={`${baseId}-badges`}
            className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8"
          >
            <h2 id={`${baseId}-badges`} className="text-2xl leading-tight">
              {orgVerification.badges.heading}
            </h2>
            {org.badges.length > 0 ? (
              <>
                <p className="mt-2 text-sm text-fg-muted">{orgVerification.badges.hint}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {org.badges.map((badge) => (
                    <li
                      key={badge}
                      className="inline-flex items-center gap-1.5 rounded-full border border-leaf/40 bg-leaf/10 px-3 py-1 text-sm font-semibold text-leaf"
                    >
                      <BadgeCheck className="size-4" />
                      {badgeNames[badge] ?? badge}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-sm text-fg-muted">{orgVerification.badges.none}</p>
            )}
          </motion.section>
        )}
      </div>
    </motion.div>
  )
}
