import { CircleCheck } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { adminRoles } from '../../data/adminRoles.js'
import { roleReviewReasons } from '../../data/roleReviewReasons.js'
import {
  ROLE_DECISION_NOTE_MAX_LENGTH,
  ROLE_DECISION_REASON_IDS,
  decisionsFor,
  emptyRoleDecision,
  roleDecisionFailure,
  sendRoleDecision,
  validateRoleDecision,
} from '../../lib/adminRoles.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import TextAreaField from '../forms/TextAreaField.jsx'

const copy = adminRoles.review.decision
const FIELDS = ['reason', 'note']
const REASON_OPTIONS = ROLE_DECISION_REASON_IDS.map((id) => ({ value: id, label: roleReviewReasons[id] }))

/**
 * The moderator's decision on one role. A role in review is approved, sent back to the NGO's
 * drafts, or removed; sending back and removing need a reason and a note. A live role can be
 * removed behind its own button. Support staff see that only moderators decide. After a decision
 * the panel says the NGO was emailed and its heading takes focus. onDecided(view) gets the review
 * page's new view from the API.
 */
export default function RoleDecisionPanel({ review, onDecided }) {
  const { refresh } = useSession()
  const baseId = useId()
  const ids = {
    heading: `${baseId}-heading`,
    choice: `${baseId}-choice`,
    reason: `${baseId}-reason`,
    note: `${baseId}-note`,
    remove: `${baseId}-remove`,
  }
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const focusHeading = useRef(false)
  // Opening the remove form moves focus into it, and Cancel brings it back to the button.
  const focusRemove = useRef(false)

  const { status } = review.opportunity
  const choices = decisionsFor(status)
  const inReview = status === 'in_review'
  const [draft, setDraft] = useState(() => emptyRoleDecision())
  const [removing, setRemoving] = useState(false)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  useEffect(() => {
    if (!focusHeading.current) return
    focusHeading.current = false
    headingRef.current?.focus()
  }, [status])

  useEffect(() => {
    if (!focusRemove.current) return
    focusRemove.current = false
    if (removing) document.getElementById(ids.reason)?.focus()
    else document.getElementById(ids.remove)?.focus()
  }, [removing, ids.reason, ids.remove])

  const fieldIds = { reason: ids.reason, note: ids.note }
  const summary = [
    ...FIELDS.filter((field) => errors[field]).map((field) => ({ id: fieldIds[field], message: errors[field] })),
    ...(failure ? [{ message: failure }] : []),
  ]

  function change(field, value) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const rest = { ...current }
      delete rest[field]
      return rest
    })
  }

  function fail(fields, message) {
    setErrors(fields)
    setFailure(message)
    setAttempts((count) => count + 1)
  }

  function startRemoving(open) {
    focusRemove.current = true
    setRemoving(open)
    setDraft(emptyRoleDecision(open ? 'remove' : 'approve'))
    setErrors({})
    setFailure(null)
    setDone(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    const problems = validateRoleDecision(draft)
    if (Object.keys(problems).length > 0) {
      fail(problems, null)
      return
    }
    setBusy(true)
    setFailure(null)
    try {
      const view = await sendRoleDecision(review.opportunity.id, draft)
      focusHeading.current = true
      setDone(copy.done[draft.decision])
      setDraft(emptyRoleDecision())
      setRemoving(false)
      setErrors({})
      onDecided(view)
    } catch (error) {
      if (error.status === 401) refresh()
      else {
        const { fields, message } = roleDecisionFailure(error)
        fail(fields, message)
      }
    } finally {
      setBusy(false)
    }
  }

  const canDecide = review.canDecide
  const live = choices.length > 0 && !inReview
  const deciding = canDecide && (inReview || (live && removing))

  return (
    <section aria-labelledby={ids.heading} className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8 xl:p-6">
      <h2 id={ids.heading} ref={headingRef} tabIndex={-1} className="text-2xl leading-tight focus:outline-none">
        {copy.heading}
      </h2>

      <p role="status" className={done ? 'mt-4 flex items-start gap-2 rounded-2xl bg-leaf/10 p-3 text-sm text-fg' : 'sr-only'}>
        {done && <CircleCheck className="mt-0.5 size-4 shrink-0 text-leaf" />}
        {done}
      </p>

      {!canDecide && <p className="mt-3 text-sm text-fg-muted">{copy.readOnly}</p>}
      {canDecide && copy.settled[status] && <p className="mt-3 text-sm text-fg-muted">{copy.settled[status]}</p>}
      {canDecide && live && !removing && (
        <>
          <p className="mt-3 text-sm text-fg-muted">{copy.live.intro}</p>
          <Button id={ids.remove} variant="secondary" className="mt-5 w-full" onClick={() => startRemoving(true)}>
            {copy.live.open}
          </Button>
        </>
      )}

      {deciding && (
        <form noValidate aria-labelledby={ids.heading} onSubmit={handleSubmit} className="mt-5 space-y-6">
          <ErrorSummary ref={summaryRef} errors={summary} />

          {inReview ? (
            <ChoiceCards
              id={ids.choice}
              name={`${baseId}-decision`}
              legend={copy.choice.legend}
              columns={1}
              options={choices.map((value) => ({ value, ...copy.choice[value] }))}
              value={draft.decision}
              onChange={(value) => change('decision', value)}
            />
          ) : (
            <p className="text-sm text-fg-muted">{copy.live.intro}</p>
          )}

          {draft.decision === 'approve' ? (
            <p className="text-sm text-fg-muted">{copy.approveFrom[review.review?.from ?? 'draft']}</p>
          ) : (
            <>
              <ChoiceCards
                id={ids.reason}
                name={`${baseId}-reason`}
                legend={copy.reason.legend}
                columns={1}
                options={REASON_OPTIONS}
                value={draft.reason}
                error={errors.reason}
                onChange={(value) => change('reason', value)}
              />
              <TextAreaField
                id={ids.note}
                label={copy.note.label}
                hint={copy.note.hint}
                error={errors.note}
                rows={5}
                maxLength={ROLE_DECISION_NOTE_MAX_LENGTH}
                value={draft.note}
                onChange={(event) => change('note', event.target.value)}
              />
            </>
          )}

          <div className="flex flex-col gap-3">
            <Button type="submit" loading={busy} loadingLabel={copy.saving} className="w-full">
              {copy.submit[draft.decision]}
            </Button>
            {live && (
              <Button variant="quiet" className="w-full" onClick={() => !busy && startRemoving(false)}>
                {copy.live.cancel}
              </Button>
            )}
          </div>
        </form>
      )}
    </section>
  )
}
