import { Building2, UserPlus, UserRound } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { emailField, newPassword, signup } from '../../data/account.js'
import { signUp, signUpFailure, validateSignUp } from '../../lib/account.js'
import Button from '../forms/Button.jsx'
import CheckboxField from '../forms/CheckboxField.jsx'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import PasswordField from '../forms/PasswordField.jsx'
import TextField from '../forms/TextField.jsx'
import TextLink from './TextLink.jsx'

const ICONS = { UserRound, Building2 }
const ACCOUNT_TYPES = signup.accountType.options.map((option) => ({ ...option, icon: ICONS[option.icon] }))
// The order of the fields on the page, which the error summary follows.
const FIELDS = ['accountType', 'name', 'email', 'password', 'ageConfirmed', 'acceptedTerms']

/**
 * The sign-up form: account type, name, email, password, the 18+ box and the Terms box.
 * initialValues: { accountType, name, email, ageConfirmed, acceptedTerms } to start from; the
 * password always starts empty. onSignedUp(values) runs once the server has accepted the
 * details, with everything but the password. next: where the confirmation link leads on to.
 */
export default function SignupForm({ initialValues, next, onSignedUp }) {
  const baseId = useId()
  const ids = Object.fromEntries(FIELDS.map((field) => [field, `${baseId}-${field}`]))
  const summaryRef = useRef(null)
  const [values, setValues] = useState({ ...initialValues, password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [failure, setFailure] = useState(null) // a message about no field in particular
  const [submitting, setSubmitting] = useState(false)
  // Counts failed attempts; each one moves focus to the error summary.
  const [failedAttempts, setFailedAttempts] = useState(0)

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus()
  }, [failedAttempts])

  const summary = [
    ...Object.entries(fieldErrors)
      .sort(([a], [b]) => FIELDS.indexOf(a) - FIELDS.indexOf(b))
      .map(([field, message]) => ({ id: ids[field], message })),
    ...(failure ? [{ message: failure }] : []),
  ]

  function change(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    // An inline error goes as soon as they start fixing it.
    if (fieldErrors[field]) {
      setFieldErrors((current) => {
        const rest = { ...current }
        delete rest[field]
        return rest
      })
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const errors = validateSignUp(values)
    setFieldErrors(errors)
    setFailure(null)
    if (Object.keys(errors).length > 0) {
      setFailedAttempts((count) => count + 1)
      return
    }

    setSubmitting(true)
    try {
      await signUp(values, { next })
      const { accountType, name, email, ageConfirmed, acceptedTerms } = values
      onSignedUp({ accountType, name: name.trim(), email: email.trim(), ageConfirmed, acceptedTerms })
    } catch (error) {
      const { fields, message } = signUpFailure(error)
      setFieldErrors(fields)
      setFailure(message)
      setFailedAttempts((count) => count + 1)
      setSubmitting(false)
    }
  }

  const terms = signup.fields.terms

  return (
    <>
      <ErrorSummary ref={summaryRef} errors={summary} className="mb-6" />

      <form noValidate onSubmit={handleSubmit} className="space-y-6">
        <ChoiceCards
          id={ids.accountType}
          name="accountType"
          legend={signup.accountType.legend}
          options={ACCOUNT_TYPES}
          value={values.accountType}
          onChange={(value) => change('accountType', value)}
          error={fieldErrors.accountType}
        />
        <TextField
          id={ids.name}
          label={signup.fields.name.label}
          name="name"
          autoComplete="name"
          required
          value={values.name}
          onChange={(event) => change('name', event.target.value)}
          error={fieldErrors.name}
        />
        <TextField
          id={ids.email}
          label={emailField.label}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={values.email}
          onChange={(event) => change('email', event.target.value)}
          error={fieldErrors.email}
        />
        <PasswordField
          id={ids.password}
          label={signup.fields.password.label}
          hint={newPassword.hint}
          name="password"
          autoComplete="new-password"
          required
          value={values.password}
          onChange={(event) => change('password', event.target.value)}
          error={fieldErrors.password}
        />
        <div className="space-y-3">
          <CheckboxField
            id={ids.ageConfirmed}
            name="ageConfirmed"
            label={signup.fields.age.label}
            checked={values.ageConfirmed}
            onChange={(event) => change('ageConfirmed', event.target.checked)}
            error={fieldErrors.ageConfirmed}
          />
          <CheckboxField
            id={ids.acceptedTerms}
            name="acceptedTerms"
            label={
              <>
                {terms.before}{' '}
                <TextLink to="/terms" newTabLabel={terms.newTab}>
                  {terms.termsLink}
                </TextLink>{' '}
                {terms.between}{' '}
                <TextLink to="/privacy" newTabLabel={terms.newTab}>
                  {terms.privacyLink}
                </TextLink>
              </>
            }
            checked={values.acceptedTerms}
            onChange={(event) => change('acceptedTerms', event.target.checked)}
            error={fieldErrors.acceptedTerms}
          />
        </div>
        <Button type="submit" icon={UserPlus} loading={submitting} loadingLabel={signup.submitting} className="w-full">
          {signup.submit}
        </Button>
      </form>
    </>
  )
}
