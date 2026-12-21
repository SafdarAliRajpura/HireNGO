import { BriefcaseBusiness, CircleCheck, Send, ShieldCheck } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { team } from '../../data/team.js'
import { sendInvite, teamFailure, validateInvite } from '../../lib/team.js'
import useSession from '../../session/useSession.js'
import Button from '../forms/Button.jsx'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import TextField from '../forms/TextField.jsx'

const copy = team.invite
const ICONS = { BriefcaseBusiness, ShieldCheck }
const ROLE_OPTIONS = copy.role.options.map((option) => ({ ...option, icon: ICONS[option.icon] }))
const FIELDS = ['email', 'role']
const EMPTY = { email: '', role: 'recruiter' }

/**
 * "Invite a colleague": an email address and a role (Recruiter or Admin). Once the invite is
 * sent, onSent(invites) gets the invites now open, the address clears for the next one and a
 * note says where it went. Problems show in an error summary, which takes focus.
 */
export default function InviteForm({ org, onSent }) {
  const { refresh } = useSession()
  const baseId = useId()
  const ids = { email: `${baseId}-email`, role: `${baseId}-role` }
  const summaryRef = useRef(null)

  const [draft, setDraft] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState(null)

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  const summary = [
    ...FIELDS.filter((field) => errors[field]).map((field) => ({ id: ids[field], message: errors[field] })),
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
    setSentTo(null)
  }

  function fail(fields, message) {
    setErrors(fields)
    setFailure(message)
    setAttempts((count) => count + 1)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    const problems = validateInvite(draft)
    if (Object.keys(problems).length > 0) {
      fail(problems, null)
      return
    }
    setSending(true)
    setFailure(null)
    setSentTo(null)
    try {
      const invites = await sendInvite(org.id, draft)
      const email = draft.email.trim().toLowerCase()
      setDraft((current) => ({ ...EMPTY, role: current.role }))
      setErrors({})
      setSentTo(email)
      onSent(invites)
    } catch (error) {
      if (error.status === 401) {
        refresh()
        return
      }
      const { fields, message } = teamFailure(error, FIELDS)
      fail(fields, message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section aria-labelledby={`${baseId}-heading`} className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
      <h2 id={`${baseId}-heading`} className="text-2xl leading-tight">
        {copy.heading}
      </h2>
      <p className="mt-2 text-sm text-fg-muted">{copy.intro}</p>
      <ErrorSummary ref={summaryRef} errors={summary} className="mt-6" />
      <form noValidate aria-labelledby={`${baseId}-heading`} onSubmit={handleSubmit} className="mt-6 space-y-6">
        <TextField
          id={ids.email}
          type="email"
          name="email"
          autoComplete="off"
          spellCheck={false}
          label={copy.email.label}
          hint={copy.email.hint}
          value={draft.email}
          onChange={(event) => change('email', event.target.value)}
          error={errors.email}
        />
        <ChoiceCards
          id={ids.role}
          name={`${baseId}-role`}
          legend={copy.role.legend}
          options={ROLE_OPTIONS}
          value={draft.role}
          onChange={(value) => change('role', value)}
          error={errors.role}
          columns={1}
        />
        <div>
          <Button type="submit" icon={Send} loading={sending} loadingLabel={copy.sending} className="w-full">
            {copy.submit}
          </Button>
          {/* Always present, so screen readers hear the note when it appears. */}
          <p role="status" className="text-sm font-semibold text-leaf">
            {sentTo && (
              <span className="mt-4 flex items-start gap-2">
                <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span className="break-all">{copy.sent(sentTo)}</span>
              </span>
            )}
          </p>
        </div>
      </form>
    </section>
  )
}
