import { useEffect, useId, useRef, useState } from 'react'
import { adminFaq } from '../../data/adminFaq.js'
import { FAQ_LIMITS, faqAudiences } from '../../data/faq.js'
import { FAQ_FIELDS, faqFailure, validateFaq } from '../../lib/adminFaq.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import SelectField from '../forms/SelectField.jsx'
import TextAreaField from '../forms/TextAreaField.jsx'
import TextField from '../forms/TextField.jsx'

const copy = adminFaq.form
const AUDIENCE_OPTIONS = faqAudiences.map((audience) => ({ value: audience.id, label: audience.label }))

/**
 * Adding (mode 'add') or editing (mode 'edit', with faq) one question: who it is for, the
 * question and the answer. Its heading takes focus when it opens. onSubmit(draft) saves it and
 * rejects with the ApiError when the server refuses; problems then show in an error summary,
 * which takes focus.
 */
export default function FaqForm({ mode, faq, initial, onSubmit, onCancel }) {
  const { refresh } = useSession()
  const baseId = useId()
  const ids = { audience: `${baseId}-audience`, question: `${baseId}-question`, answer: `${baseId}-answer` }
  const headingRef = useRef(null)
  const summaryRef = useRef(null)

  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const [saving, setSaving] = useState(false)
  const adding = mode === 'add'

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  const summary = [
    ...FAQ_FIELDS.filter((field) => errors[field]).map((field) => ({ id: ids[field], message: errors[field] })),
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

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    const problems = validateFaq(draft)
    if (Object.keys(problems).length > 0) {
      fail(problems, null)
      return
    }
    setSaving(true)
    setFailure(null)
    try {
      await onSubmit(draft)
    } catch (error) {
      if (error.status === 401) {
        refresh()
        return
      }
      const { fields, message } = faqFailure(error)
      fail(fields, message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      aria-labelledby={`${baseId}-heading`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
      className="rounded-3xl border border-accent bg-surface p-5 shadow-soft sm:p-8"
    >
      <h2 id={`${baseId}-heading`} ref={headingRef} tabIndex={-1} className="text-2xl leading-tight focus:outline-none">
        {adding ? copy.addHeading : copy.editHeading}
      </h2>
      {!adding && <p className="mt-2 text-sm break-all text-fg-muted">{copy.slugNote(faq.slug)}</p>}
      <ErrorSummary ref={summaryRef} errors={summary} className="mt-6" />
      <form noValidate aria-labelledby={`${baseId}-heading`} onSubmit={handleSubmit} className="mt-6 space-y-6">
        <SelectField
          id={ids.audience}
          label={copy.audience.label}
          options={AUDIENCE_OPTIONS}
          placeholder={false}
          value={draft.audience}
          onChange={(event) => change('audience', event.target.value)}
          error={errors.audience}
          className="sm:max-w-xs"
        />
        <TextField
          id={ids.question}
          label={copy.question.label}
          hint={copy.question.hint}
          value={draft.question}
          onChange={(event) => change('question', event.target.value)}
          error={errors.question}
          autoComplete="off"
        />
        <TextAreaField
          id={ids.answer}
          label={copy.answer.label}
          hint={copy.answer.hint}
          rows={7}
          maxLength={FAQ_LIMITS.answerMax}
          value={draft.answer}
          onChange={(event) => change('answer', event.target.value)}
          error={errors.answer}
        />
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={saving} loadingLabel={adding ? copy.adding : copy.saving}>
            {adding ? copy.add : copy.save}
          </Button>
          <Button variant="quiet" onClick={onCancel}>
            {copy.cancel}
          </Button>
        </div>
      </form>
    </section>
  )
}
