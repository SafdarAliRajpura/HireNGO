import { CircleCheck } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { adminVerifications } from '../../data/adminVerifications.js'
import { badgeNames } from '../../data/verificationDecisions.js'
import {
  DECISION_NOTE_MAX_LENGTH,
  DECISION_REASON_IDS,
  badgeChoices,
  decisionFailure,
  emptyDecision,
  sendDecision,
  validateDecision,
} from '../../lib/adminVerifications.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import CheckboxField from '../forms/CheckboxField.jsx'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import TextAreaField from '../forms/TextAreaField.jsx'

const copy = adminVerifications.review.decision
const FIELDS = ['badges', 'reason', 'note']

/**
 * The moderator's decision on one NGO. A pending NGO is approved with its badges (only those
 * whose certificate was sent can be chosen) or sent back with a reason and a note; a verified
 * one can have its verification revoked the same way. Support staff see that only moderators
 * decide. After a decision the panel says the NGO was emailed and its heading takes focus.
 * onDecided(view) gets the review page's new view from the API.
 */
export default function DecisionPanel({ review, onDecided }) {
  const { refresh } = useSession()
  const baseId = useId()
  const ids = {
    heading: `${baseId}-heading`,
    choice: `${baseId}-choice`,
    badges: `${baseId}-badge`,
    reason: `${baseId}-reason`,
    note: `${baseId}-note`,
    revoke: `${baseId}-revoke`,
  }
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const focusHeading = useRef(false)
  // Opening the revoke form moves focus into it, and Cancel brings it back to the button.
  const focusRevoke = useRef(false)

  const { status } = review.verification
  const [draft, setDraft] = useState(() => emptyDecision())
  const [revoking, setRevoking] = useState(false)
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
    if (!focusRevoke.current) return
    focusRevoke.current = false
    if (revoking) document.getElementById(ids.reason)?.focus()
    else document.getElementById(ids.revoke)?.focus()
  }, [revoking, ids.reason, ids.revoke])

  const choices = badgeChoices(review.verification.documents)
  const firstBadge = choices.find((choice) => choice.available)?.id
  const fieldIds = { badges: firstBadge ? `${ids.badges}-${firstBadge}` : ids.choice, reason: ids.reason, note: ids.note }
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

  function toggleBadge(id, checked) {
    change('badges', checked ? [...draft.badges, id] : draft.badges.filter((badge) => badge !== id))
  }

  function fail(fields, message) {
    setErrors(fields)
    setFailure(message)
    setAttempts((count) => count + 1)
  }

  function startRevoking(open) {
    focusRevoke.current = true
    setRevoking(open)
    setDraft(emptyDecision(open ? 'revoke' : 'approve'))
    setErrors({})
    setFailure(null)
    setDone(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    const problems = validateDecision(draft)
    if (Object.keys(problems).length > 0) {
      fail(problems, null)
      return
    }
    setBusy(true)
    setFailure(null)
    try {
      const view = await sendDecision(review.organization.id, draft)
      focusHeading.current = true
      setDone(copy.done[draft.decision])
      setDraft(emptyDecision())
      setRevoking(false)
      setErrors({})
      onDecided(view)
    } catch (error) {
      if (error.status === 401) refresh()
      else {
        const { fields, message } = decisionFailure(error)
        fail(fields, message)
      }
    } finally {
      setBusy(false)
    }
  }

  const canDecide = review.canDecide
  const deciding = canDecide && (status === 'pending' || (status === 'verified' && revoking))
  const reasonOptions = DECISION_REASON_IDS.map((id) => ({ value: id, label: copy.reason.options[id] }))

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
      {canDecide && status === 'verified' && !revoking && (
        <>
          <p className="mt-3 text-sm text-fg-muted">{copy.revoke.intro}</p>
          <Button id={ids.revoke} variant="secondary" className="mt-5 w-full" onClick={() => startRevoking(true)}>
            {copy.revoke.open}
          </Button>
        </>
      )}

      {deciding && (
        <form noValidate aria-labelledby={ids.heading} onSubmit={handleSubmit} className="mt-5 space-y-6">
          <ErrorSummary ref={summaryRef} errors={summary} />

          {status === 'pending' && (
            <ChoiceCards
              id={ids.choice}
              name={`${baseId}-decision`}
              legend={copy.choice.legend}
              columns={1}
              options={['approve', 'reject'].map((value) => ({ value, ...copy.choice[value] }))}
              value={draft.decision}
              onChange={(value) => change('decision', value)}
            />
          )}
          {status === 'verified' && <p className="text-sm text-fg-muted">{copy.revoke.intro}</p>}

          {draft.decision === 'approve' ? (
            <fieldset aria-describedby={`${ids.badges}-hint`}>
              <legend className="text-sm font-semibold text-fg">{copy.badges.legend}</legend>
              <p id={`${ids.badges}-hint`} className="mt-1 text-sm text-fg-muted">
                {copy.badges.hint}
              </p>
              {errors.badges && <p className="mt-2 text-sm font-semibold text-madder">{errors.badges}</p>}
              <div className="mt-3 space-y-1">
                {choices.map((choice) => (
                  <CheckboxField
                    key={choice.id}
                    id={`${ids.badges}-${choice.id}`}
                    label={badgeNames[choice.id]}
                    hint={choice.available ? null : copy.badges.missing}
                    disabled={!choice.available}
                    checked={draft.badges.includes(choice.id)}
                    onChange={(event) => toggleBadge(choice.id, event.target.checked)}
                  />
                ))}
              </div>
            </fieldset>
          ) : (
            <>
              <ChoiceCards
                id={ids.reason}
                name={`${baseId}-reason`}
                legend={copy.reason.legend}
                columns={1}
                options={reasonOptions}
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
                maxLength={DECISION_NOTE_MAX_LENGTH}
                value={draft.note}
                onChange={(event) => change('note', event.target.value)}
              />
            </>
          )}

          <div className="flex flex-col gap-3">
            <Button type="submit" loading={busy} loadingLabel={copy.saving} className="w-full">
              {copy.submit[draft.decision]}
            </Button>
            {status === 'verified' && (
              <Button variant="quiet" className="w-full" onClick={() => !busy && startRevoking(false)}>
                {copy.revoke.cancel}
              </Button>
            )}
          </div>
        </form>
      )}
    </section>
  )
}
