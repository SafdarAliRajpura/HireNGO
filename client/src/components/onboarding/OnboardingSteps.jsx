import { motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { onboarding } from '../../data/onboarding.js'
import useScrollTo from '../../hooks/useScrollTo.js'
import { homeFor } from '../../lib/appAreas.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import {
  addSkill,
  draftFrom,
  profileBody,
  saveFailure,
  saveProfile,
  startingStep,
  throughStep,
  validateAvailability,
  withSaved,
} from '../../lib/talentProfile.js'
import useSession from '../../session/useSession.js'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import Knot from '../thread/Knot.jsx'
import AvailabilityStep from './AvailabilityStep.jsx'
import CausesStep from './CausesStep.jsx'
import IntentStep from './IntentStep.jsx'
import OnboardingProgress from './OnboardingProgress.jsx'
import SkillsStep from './SkillsStep.jsx'
import StepActions from './StepActions.jsx'

const { steps } = onboarding
// The fields in page order, which the error summary follows. skill is the typed skill.
const FIELDS = ['intents', 'causes', 'skill', 'hours', 'modes', 'city', 'state']

/**
 * The four onboarding steps for a loaded profile. Continue saves the answers up to this step and
 * moves on; Skip moves on without this step's answers (putting back what was saved); Back keeps
 * them unsaved. Finishing (or skipping the last step) marks onboarding as done and opens /app.
 * Each new step moves focus to its heading. ?step=causes opens that step first.
 */
export default function OnboardingSteps({ profile }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const scrollTo = useScrollTo()
  const { refresh } = useSession()
  const baseId = useId()
  const ids = Object.fromEntries(FIELDS.map((field) => [field, `${baseId}-${field}`]))
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const focusHeading = useRef(false)

  const [index, setIndex] = useState(() => startingStep(searchParams.get('step')))
  const [saved, setSaved] = useState(() => draftFrom(profile))
  const [draft, setDraft] = useState(saved)
  const [skillText, setSkillText] = useState('')
  const [errors, setErrors] = useState({})
  // A skill that Add or a suggestion could not take; shown beside the field only.
  const [addError, setAddError] = useState(null)
  const [failure, setFailure] = useState(null) // a message about no field in particular
  const [busy, setBusy] = useState(null)
  // Counts failed attempts; each one moves focus to the error summary.
  const [failedAttempts, setFailedAttempts] = useState(0)

  const step = steps[index]
  const last = index === steps.length - 1

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  useEffect(() => {
    if (!focusHeading.current) return
    focusHeading.current = false
    scrollTo('top', { immediate: true })
    headingRef.current?.focus({ preventScroll: true })
  }, [index, scrollTo])

  const summary = [
    ...Object.entries(errors)
      .sort(([a], [b]) => FIELDS.indexOf(a) - FIELDS.indexOf(b))
      .map(([field, message]) => ({ id: ids[field], message })),
    ...(failure ? [{ message: failure }] : []),
  ]

  function goTo(nextIndex) {
    setErrors({})
    setAddError(null)
    setFailure(null)
    focusHeading.current = true
    setIndex(nextIndex)
  }

  function change(field, value) {
    setDraft((current) => ({ ...current, [field]: value }))
    // An inline error goes as soon as they start fixing it.
    if (errors[field]) setFieldError(field, null)
  }

  function setFieldError(field, message) {
    setErrors((current) => {
      const rest = { ...current }
      if (message) rest[field] = message
      else delete rest[field]
      return rest
    })
  }

  function fail(fields, message) {
    setErrors(fields)
    setFailure(message)
    setFailedAttempts((count) => count + 1)
  }

  async function save(nextDraft, { finish, action }) {
    setBusy(action)
    setFailure(null)
    try {
      const body = profileBody(throughStep(nextDraft, saved, step.id), { onboarded: finish })
      const stored = draftFrom(await saveProfile(body))
      setSaved(stored)
      setDraft(throughStep(stored, nextDraft, step.id))
      if (finish) {
        navigate(homeFor('talent'), { replace: true })
        return
      }
      goTo(index + 1)
    } catch (error) {
      // Signed out meanwhile: the page sends them to log in.
      if (error.status === 401) {
        refresh()
        return
      }
      const { fields, message } = saveFailure(error)
      fail(fields, message)
    } finally {
      setBusy(null)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return

    let next = draft
    if (step.id === 'skills' && skillText.trim()) {
      // A skill still in the field is added, as if they had pressed Add. One already listed
      // is simply dropped.
      const result = addSkill(draft.skills, skillText)
      if (result.error && result.error !== step.errors.repeated) {
        fail({ skill: result.error }, null)
        return
      }
      if (result.skills) {
        next = { ...draft, skills: result.skills }
        setDraft(next)
      }
      setSkillText('')
    }
    if (step.id === 'availability') {
      const problems = validateAvailability(next)
      if (Object.keys(problems).length > 0) {
        fail(problems, null)
        return
      }
    }
    await save(next, { finish: last, action: 'next' })
  }

  async function handleSkip() {
    if (busy) return
    const next = withSaved(draft, saved, step.id)
    setDraft(next)
    setSkillText('')
    if (last) {
      setErrors({})
      await save(next, { finish: true, action: 'skip' })
      return
    }
    goTo(index + 1)
  }

  const headingId = `${baseId}-heading`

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
            {onboarding.eyebrow} · {onboarding.step} {index + 1} {onboarding.of} {steps.length}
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
            <form noValidate aria-labelledby={headingId} onSubmit={handleSubmit}>
              {step.id === 'intent' && (
                <IntentStep
                  copy={step}
                  id={ids.intents}
                  value={draft.intents}
                  onChange={(value) => change('intents', value)}
                  error={errors.intents}
                />
              )}
              {step.id === 'causes' && (
                <CausesStep
                  copy={step}
                  id={ids.causes}
                  value={draft.causes}
                  onChange={(value) => change('causes', value)}
                  error={errors.causes}
                />
              )}
              {step.id === 'skills' && (
                <SkillsStep
                  copy={step}
                  id={ids.skill}
                  skills={draft.skills}
                  causes={draft.causes}
                  onChange={(value) => change('skills', value)}
                  text={skillText}
                  onTextChange={setSkillText}
                  error={errors.skill ?? addError}
                  onError={(message) => {
                    setAddError(message)
                    if (errors.skill) setFieldError('skill', null)
                  }}
                />
              )}
              {step.id === 'availability' && (
                <AvailabilityStep copy={step} ids={ids} draft={draft} onChange={change} errors={errors} />
              )}
              <StepActions
                last={last}
                busy={busy}
                onBack={index > 0 ? () => goTo(index - 1) : null}
                onSkip={handleSkip}
              />
            </form>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
