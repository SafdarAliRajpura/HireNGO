import { useId, useRef, useState } from 'react'
import { emailField } from '../../data/account.js'
import { emailProblem, requestProblem } from '../../lib/account.js'
import Button from '../forms/Button.jsx'
import TextField from '../forms/TextField.jsx'

/**
 * One email field and a button, for asking the server to email a link (a new confirmation link,
 * a password reset). request(email) sends it; onSent(email) runs once the server has answered.
 * A problem is shown beside the field, or under the button when it is about no field, and focus
 * goes to the field so it can be fixed.
 */
export default function EmailRequestForm({ request, onSent, submit, submitting, icon }) {
  const inputId = useId()
  const inputRef = useRef(null)
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [problem, setProblem] = useState(null)
  const [sending, setSending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (sending) return

    const invalid = emailProblem(email)
    setError(invalid)
    setProblem(null)
    if (invalid) {
      inputRef.current?.focus()
      return
    }

    setSending(true)
    try {
      await request(email)
      onSent(email.trim())
    } catch (failure) {
      setProblem(requestProblem(failure))
    } finally {
      setSending(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      <TextField
        ref={inputRef}
        id={inputId}
        label={emailField.label}
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        value={email}
        onChange={(event) => {
          setEmail(event.target.value)
          if (error) setError(null)
        }}
        error={error}
      />
      <Button type="submit" icon={icon} loading={sending} loadingLabel={submitting} className="w-full">
        {submit}
      </Button>
      {problem && (
        <p role="alert" className="text-sm font-semibold text-madder">
          {problem}
        </p>
      )}
    </form>
  )
}
