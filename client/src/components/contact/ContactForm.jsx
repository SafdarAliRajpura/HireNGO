import { Send, ShieldExclamationPoint } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { CONTACT_LIMITS, contactPage, contactTopics } from '../../data/contact.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { CONTACT_FIELDS, contactFailure, emptyDraft, sendContact, validateContact } from '../../lib/contact.js'
import { ease } from '../../lib/motion.js'
import TextLink from '../account/TextLink.jsx'
import Button from '../forms/Button.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import TextAreaField from '../forms/TextAreaField.jsx'
import TextField from '../forms/TextField.jsx'
import TopicChips from './TopicChips.jsx'

const copy = contactPage.form

/**
 * The Contact Us form: name, email, topic and message, plus a field only bots see. It checks the
 * draft before sending; problems, the server's included, show in an error summary that takes
 * focus. A signed-in account's name and email fill in those fields until they are changed.
 * onSent({ reference, name, email }) runs once the message is sent.
 */
export default function ContactForm({ user, topic, onSent }) {
  const baseId = useId()
  const ids = Object.fromEntries([...CONTACT_FIELDS, 'website'].map((field) => [field, `${baseId}-${field}`]))
  const summaryRef = useRef(null)
  const reduceMotion = usePrefersReducedMotion()

  // name and email stay null until typed in, so a signed-in account's own fill them, even when the
  // session arrives after the form.
  const [draft, setDraft] = useState(() => ({ ...emptyDraft({ topic }), name: null, email: null }))
  const values = { ...draft, name: draft.name ?? user?.name ?? '', email: draft.email ?? user?.email ?? '' }
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [attempts, setAttempts] = useState(0)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  const summary = [
    ...CONTACT_FIELDS.filter((field) => errors[field]).map((field) => ({ id: ids[field], message: errors[field] })),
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
    if (sending) return
    const problems = validateContact(values)
    if (Object.keys(problems).length > 0) {
      fail(problems, null)
      return
    }
    setSending(true)
    setFailure(null)
    try {
      const { reference } = await sendContact(values)
      onSent({ reference, name: values.name, email: values.email.trim() })
    } catch (error) {
      const { fields, message } = contactFailure(error)
      fail(fields, message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <h2 id={`${baseId}-heading`} className="text-2xl leading-tight sm:text-3xl">
        {copy.heading}
      </h2>
      <p className="mt-2 text-sm text-fg-muted">{copy.intro}</p>
      <ErrorSummary ref={summaryRef} errors={summary} className="mt-6" />

      <form noValidate aria-labelledby={`${baseId}-heading`} onSubmit={handleSubmit} className="relative mt-6 space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            id={ids.name}
            label={copy.name.label}
            hint={copy.name.hint}
            name="name"
            autoComplete="name"
            maxLength={CONTACT_LIMITS.nameMax + 20}
            value={values.name}
            onChange={(event) => change('name', event.target.value)}
            error={errors.name}
          />
          <TextField
            id={ids.email}
            label={copy.email.label}
            hint={copy.email.hint}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            value={values.email}
            onChange={(event) => change('email', event.target.value)}
            error={errors.email}
          />
        </div>

        <TopicChips
          id={ids.topic}
          name="topic"
          legend={copy.topic.legend}
          topics={contactTopics}
          value={draft.topic}
          onChange={(value) => change('topic', value)}
          error={errors.topic}
        />

        {/* A word on scams when the message is about one: it unfolds under the topics. */}
        <AnimatePresence initial={false}>
          {draft.topic === 'safety' && (
            <motion.div
              key="safety"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.4, ease }}
              className="overflow-hidden"
            >
              <p className="flex items-start gap-3 rounded-2xl border border-madder/40 bg-madder/5 p-4 text-sm text-fg">
                <ShieldExclamationPoint aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-madder" />
                {copy.safety}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <TextAreaField
          id={ids.message}
          label={copy.message.label}
          hint={copy.message.hint}
          name="message"
          rows={7}
          maxLength={CONTACT_LIMITS.messageMax}
          value={draft.message}
          onChange={(event) => change('message', event.target.value)}
          error={errors.message}
        />

        {/* Only bots see this field: people and screen readers skip it. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={ids.website}>{copy.honeypot}</label>
          <input
            id={ids.website}
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={draft.website}
            onChange={(event) => change('website', event.target.value)}
          />
        </div>

        <div className="flex flex-col gap-4 border-t border-dashed border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-sm text-fg-muted">
            {copy.privacy.before} <TextLink to={copy.privacy.to}>{copy.privacy.link}</TextLink>
            {copy.privacy.after}
          </p>
          <Button type="submit" icon={Send} loading={sending} loadingLabel={copy.sending} className="w-full shrink-0 sm:w-auto">
            {copy.submit}
          </Button>
        </div>
      </form>
    </div>
  )
}
