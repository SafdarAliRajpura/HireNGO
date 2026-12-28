import { ArrowLeft } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { orgOpportunities } from '../../data/orgOpportunities.js'
import { roleWizard } from '../../data/roleWizard.js'
import useScrollTo from '../../hooks/useScrollTo.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import { roleFailure } from '../../lib/orgOpportunities.js'
import {
  AUTOSAVE_MS,
  EDITABLE_STATUSES,
  bodyFrom,
  changeForm,
  createRole,
  emptyForm,
  firstStepWith,
  formErrors,
  formFrom,
  getRole,
  indianDateOf,
  orderedProblems,
  publishRole,
  saveRole,
  validateAll,
  validateStep,
} from '../../lib/roleWizard.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import JobsMessage from '../jobs/JobsMessage.jsx'
import NgoStepActions from '../ngoOnboarding/NgoStepActions.jsx'
import OnboardingProgress from '../onboarding/OnboardingProgress.jsx'
import Knot from '../thread/Knot.jsx'
import BasicsStep from './BasicsStep.jsx'
import DetailsStep from './DetailsStep.jsx'
import LogisticsStep from './LogisticsStep.jsx'
import PreviewStep from './PreviewStep.jsx'
import QuestionsStep from './QuestionsStep.jsx'
import SaveStatus from './SaveStatus.jsx'
import SentBackNote from './SentBackNote.jsx'

const copy = roleWizard
const STEPS = copy.steps
const LINK = `inline-flex min-h-11 items-center gap-2 rounded-full py-2 text-sm font-semibold text-fg-muted transition-colors hover:text-fg focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none motion-reduce:transition-none`
const STEP_BODIES = { basics: BasicsStep, details: DetailsStep, logistics: LogisticsStep, questions: QuestionsStep }

/** What a draft sends: everything, except a title that has been emptied, which keeps the saved one. */
function draftBody(form) {
  const body = bodyFrom(form)
  if (!body.title) delete body.title
  return body
}

const isDraft = (role) => !role || role.status === 'draft'

// Fields that come and go with another: the place with the work mode, pay with the type.
const DEPENDENTS = { mode: ['city', 'state'], type: ['payMin', 'payMax', 'payPeriod'] }

/** The errors a change makes stale: the field's own, its dependents', and a changed question's. */
function staleErrors(field, before, after) {
  if (field !== 'questions') return [field, ...(DEPENDENTS[field] ?? [])]
  const now = new Map(after.map((question) => [question.id, question]))
  return [
    field,
    ...before.flatMap((question) => {
      const next = now.get(question.id)
      const kindChanged = !next || next.kind !== question.kind
      return [
        ...(kindChanged || next.prompt !== question.prompt ? [`questions.${question.id}.prompt`] : []),
        ...(kindChanged || next.options !== question.options ? [`questions.${question.id}.options`] : []),
      ]
    }),
  ]
}

/**
 * The posting wizard for one role (docs/MVP_SPEC.md, B6): Basics, Details, Logistics, Screening
 * questions and Preview. roleId is null for a new role.
 *
 * A draft saves itself a moment after each change, on every step change and when the page is
 * left; the first save makes it (once it has a title), and onCreated(id) then moves the address
 * to its edit page. A published role saves only on "Save changes", after the same checks as
 * publishing. Continue checks the step first; Publish checks every step and jumps to the first
 * with a problem, as it does when the server refuses a field. Only a verified organization may
 * publish; others are told why on the Preview step. Each new step moves focus to its heading.
 */
export default function RoleWizard({ org, roleId, base, onCreated }) {
  const navigate = useNavigate()
  const scrollTo = useScrollTo()
  const { refresh } = useSession()
  const baseId = useId()
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const focusHeading = useRef(false)

  const [today] = useState(() => indianDateOf())
  const [load, setLoad] = useState(roleId ? 'loading' : 'ready') // loading, ready, missing or error
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [role, setRole] = useState(null)
  const [form, setForm] = useState(() => emptyForm(today, org.sdgs))
  const [index, setIndex] = useState(0)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null) // a message about no field in particular
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [busy, setBusy] = useState(null) // 'publish' or 'save'
  const [saveState, setSaveState] = useState({ status: 'new' })
  // The body a published role was loaded with, to tell whether it has changes waiting.
  const [loadedJson, setLoadedJson] = useState(null)

  // The latest role and form for saves that run after a render: on a timer, or as the page closes.
  const roleRef = useRef(null)
  const formRef = useRef(form)
  const savedJson = useRef(null) // the last body the server has
  const queue = useRef(Promise.resolve()) // saves run one at a time
  const live = useRef(true)
  const callbacks = useRef({ onCreated, refresh })

  useEffect(() => {
    callbacks.current = { onCreated, refresh }
  })

  useEffect(() => {
    formRef.current = form
  }, [form])

  const step = STEPS[index]
  const draft = isDraft(role)
  const verified = org.status === 'active' && org.verification?.status === 'verified'
  const idOf = useCallback((field) => `${baseId}-${field.replace(/\./g, '-')}`, [baseId])

  /**
   * Saves the draft as it is now, once any save already running has finished, and returns the
   * role (null while it has no title). Nothing is sent when nothing has changed.
   */
  const persist = useCallback(() => {
    const run = async () => {
      const body = draftBody(formRef.current)
      const json = JSON.stringify(body)
      const current = roleRef.current
      if (json === savedJson.current) return current
      if (!current && !body.title) {
        if (live.current) setSaveState((state) => (state.status === 'new' ? state : { status: 'needsTitle' }))
        return null
      }
      if (live.current) setSaveState({ status: 'saving' })
      try {
        const { opportunity } = current ? await saveRole(org.id, current.id, body) : await createRole(org.id, body)
        savedJson.current = json
        roleRef.current = opportunity
        if (live.current) {
          setRole(opportunity)
          setSaveState(body.title ? { status: 'saved', at: new Date() } : { status: 'needsTitle' })
          if (!current) callbacks.current.onCreated(opportunity.id)
        }
        return opportunity
      } catch (error) {
        if (live.current) setSaveState({ status: 'failed', error })
        throw error
      }
    }
    const next = queue.current.then(run, run)
    queue.current = next.catch(() => {})
    return next
  }, [org.id])

  const saveInBackground = useCallback(() => {
    persist().catch((error) => {
      if (error.status === 401) callbacks.current.refresh()
    })
  }, [persist])

  // Load the role being edited.
  useEffect(() => {
    if (!roleId || roleRef.current?.id === roleId) return undefined
    const controller = new AbortController()
    getRole(org.id, roleId, { signal: controller.signal })
      .then(({ opportunity }) => {
        const loaded = formFrom(opportunity)
        const json = JSON.stringify(draftBody(loaded))
        roleRef.current = opportunity
        savedJson.current = json
        setLoadedJson(json)
        setRole(opportunity)
        setForm(loaded)
        setSaveState({ status: isDraft(opportunity) ? 'loaded' : 'published' })
        setLoad('ready')
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.status === 401) callbacks.current.refresh()
        setLoad(error.status === 404 ? 'missing' : 'error')
      })
    return () => controller.abort()
  }, [org.id, roleId, loadAttempt])

  // A draft saves a moment after the last change.
  useEffect(() => {
    if (load !== 'ready' || !draft) return undefined
    const timer = setTimeout(saveInBackground, AUTOSAVE_MS)
    return () => clearTimeout(timer)
  }, [form, load, draft, saveInBackground])

  // Leaving the page saves what a draft has not saved yet.
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
      if (isDraft(roleRef.current)) persist().catch(() => {})
    }
  }, [persist])

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  useEffect(() => {
    if (!focusHeading.current) return
    focusHeading.current = false
    scrollTo('top', { immediate: true })
    headingRef.current?.focus({ preventScroll: true })
  }, [index, scrollTo])

  function change(field, value) {
    const stale = staleErrors(field, form[field], value)
    setForm((current) => changeForm(current, field, value))
    // An inline error goes as soon as they start fixing it, or its field goes.
    setErrors((current) => {
      if (!stale.some((key) => current[key])) return current
      const rest = { ...current }
      for (const key of stale) delete rest[key]
      return rest
    })
  }

  function goTo(next) {
    setErrors({})
    setFailure(null)
    focusHeading.current = true
    setIndex(next)
    if (isDraft(roleRef.current)) saveInBackground()
  }

  function fail(problems, message = null) {
    setErrors(problems)
    setFailure(message)
    setFailedAttempts((count) => count + 1)
  }

  /** Shows the problems on the earliest step that has one. */
  function showProblems(problems) {
    const target = firstStepWith(problems)
    if (target !== index) setIndex(target)
    fail(problems)
  }

  function refused(error) {
    if (error.status === 401) {
      refresh()
      return
    }
    if (error.code === 'VALIDATION_FAILED') {
      const problems = formErrors(error.fields, formRef.current)
      if (Object.keys(problems).length > 0) {
        showProblems(problems)
        return
      }
    }
    fail({}, error.code === 'ORG_NOT_VERIFIED' || error.code === 'VALIDATION_FAILED' ? error.message : roleFailure(error))
  }

  /**
   * Saves, then publishes, then opens the roles page, which says the role is live, or that our
   * team is checking it when the scam checks held it back.
   */
  async function publish() {
    const problems = validateAll(form, { today })
    if (Object.keys(problems).length > 0) {
      showProblems(problems)
      return
    }
    setBusy('publish')
    setFailure(null)
    try {
      const saved = await persist()
      const { opportunity } = await publishRole(org.id, saved.id)
      roleRef.current = { ...saved, status: opportunity.status }
      const kind = opportunity.status === 'in_review' ? 'review' : 'published'
      navigate(base, { state: { notice: { kind, id: opportunity.id, title: opportunity.title } } })
    } catch (error) {
      if (live.current) refused(error)
    } finally {
      if (live.current) setBusy(null)
    }
  }

  /**
   * A published role's changes, checked as publishing is, then back to the roles page. An edit
   * the scam checks match sends the role to our team first.
   */
  async function saveChanges() {
    const problems = validateAll(form, { today })
    if (Object.keys(problems).length > 0) {
      showProblems(problems)
      return
    }
    setBusy('save')
    setFailure(null)
    try {
      const { opportunity } = await saveRole(org.id, role.id, bodyFrom(form))
      const kind = opportunity.status === 'in_review' ? 'review' : 'saved'
      navigate(base, { state: { notice: { kind, id: opportunity.id, title: opportunity.title } } })
    } catch (error) {
      if (live.current) refused(error)
    } finally {
      if (live.current) setBusy(null)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    if (step.id !== 'preview') {
      const problems = validateStep(step.id, form, { today })
      if (Object.keys(problems).length > 0) fail(problems)
      else goTo(index + 1)
      return
    }
    if (!draft) saveChanges()
    else if (verified) publish()
    else navigate(base)
  }

  if (load === 'loading') {
    return (
      <div role="status" className="grid min-h-64 place-items-center">
        <Knot size="lg" />
        <span className="sr-only">{copy.loading}</span>
      </div>
    )
  }
  if (load === 'missing') {
    const message = copy.missing
    return <JobsMessage as="h1" heading={message.heading} body={message.body} action={{ label: message.action, to: base }} />
  }
  if (load === 'error') {
    const message = orgOpportunities.loadFailed
    return (
      <JobsMessage
        as="h1"
        role="alert"
        heading={message.heading}
        body={message.body}
        action={{
          label: message.action,
          onClick: () => {
            setLoad('loading')
            setLoadAttempt((count) => count + 1)
          },
        }}
      />
    )
  }
  if (org.status !== 'active') {
    const message = copy.readOnly
    return <JobsMessage as="h1" heading={message.heading} body={message.body} action={{ label: message.action, to: base }} />
  }
  if (role && !EDITABLE_STATUSES.includes(role.status)) {
    const message = copy.locked
    return (
      <JobsMessage as="h1" heading={message.heading} body={message[role.status]} action={{ label: message.action, to: base }} />
    )
  }

  const headingId = `${baseId}-heading`
  const heading = step.id === 'preview' && !draft ? step.headingPublished : step.heading
  const intro = step.id === 'preview' && !draft ? step.introPublished : step.intro
  const summary = [
    ...orderedProblems(errors, form).map(([field, message]) => ({ id: idOf(field), message })),
    ...(failure ? [{ message: failure }] : []),
  ]
  const StepBody = STEP_BODIES[step.id]
  const dirty = !draft && JSON.stringify(draftBody(form)) !== loadedJson

  let mainAction = { label: copy.actions.next }
  if (step.id === 'preview') {
    if (!draft) mainAction = { label: copy.actions.save, loading: busy === 'save', loadingLabel: copy.actions.saving }
    else if (verified) mainAction = { label: copy.actions.publish, loading: busy === 'publish', loadingLabel: copy.actions.publishing }
    else mainAction = { label: copy.actions.done }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <Link to={base} className={LINK}>
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
          {copy.backToRoles}
        </Link>
        <SaveStatus state={saveState} published={!draft} dirty={dirty} />
      </div>

      <div className="mt-6">
        <OnboardingProgress steps={STEPS} current={index} />
      </div>

      {draft && role?.review?.decision === 'rejected' && (
        <div className="mt-8">
          <SentBackNote review={role.review} />
        </div>
      )}

      <motion.div key={step.id} variants={stagger} initial="hidden" animate="visible" className="mt-8">
        <motion.p
          variants={fadeUp}
          className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase"
        >
          <Knot size="sm" />
          {copy.eyebrow[role?.status ?? 'new'] ?? copy.eyebrow.new} · {copy.step} {index + 1} {copy.of} {STEPS.length}
        </motion.p>
        <motion.h1
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          variants={fadeUp}
          className="mt-4 text-[clamp(2rem,4.5vw,3rem)] leading-tight text-balance focus:outline-none"
        >
          {heading.lead} <em>{heading.emphasis}</em>
        </motion.h1>
        <motion.p variants={fadeUp} className="mt-3 text-fg-muted">
          {intro}
        </motion.p>

        <motion.div variants={fadeUp} className="mt-8 rounded-3xl border border-border bg-surface p-5 shadow-soft sm:p-8">
          <ErrorSummary
            ref={summaryRef}
            errors={summary}
            title={summary.some((item) => item.id) ? undefined : copy.failedTitle}
            className="mb-6"
          />
          <form noValidate aria-labelledby={headingId} onSubmit={handleSubmit}>
            {StepBody ? (
              <StepBody form={form} errors={errors} idOf={idOf} today={today} onChange={change} />
            ) : (
              <PreviewStep form={form} role={role} org={org} draft={draft} verified={verified} />
            )}

            <NgoStepActions onBack={index > 0 ? () => goTo(index - 1) : null}>
              <Button
                type="submit"
                loading={mainAction.loading}
                loadingLabel={mainAction.loadingLabel}
                className="w-full sm:w-auto"
              >
                {mainAction.label}
              </Button>
            </NgoStepActions>
          </form>
        </motion.div>
      </motion.div>
    </div>
  )
}
