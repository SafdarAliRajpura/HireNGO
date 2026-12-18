import { ArrowRight, Building2, UserRound } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { signup, welcome } from '../../data/account.js'
import { chooseAccountType, requestProblem, validateAccountChoice } from '../../lib/account.js'
import Button from '../forms/Button.jsx'
import CheckboxField from '../forms/CheckboxField.jsx'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import TextLink from './TextLink.jsx'

const ICONS = { UserRound, Building2 }
const ACCOUNT_TYPES = signup.accountType.options.map((option) => ({ ...option, icon: ICONS[option.icon] }))
// The order of the fields on the page, which the error summary follows.
const FIELDS = ['accountType', 'ageConfirmed', 'acceptedTerms']

/**
 * The /welcome form: what email sign-up asks and Google does not, namely the account type, the
 * 18+ box and the Terms box. initialType: the card chosen at first ('' for none).
 * onChosen(accountType) runs once the server has stored the choice; onTaken() when the account
 * already had a type (chosen in another tab, say), so the page can move on.
 */
export default function AccountChoiceForm({ initialType, onChosen, onTaken }) {
  const baseId = useId()
  const ids = Object.fromEntries(FIELDS.map((field) => [field, `${baseId}-${field}`]))
  const summaryRef = useRef(null)
  const [values, setValues] = useState({ accountType: initialType, ageConfirmed: false, acceptedTerms: false })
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

  function fail(fields, message) {
    setFieldErrors(fields)
    setFailure(message)
    setFailedAttempts((count) => count + 1)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const errors = validateAccountChoice(values)
    if (Object.keys(errors).length > 0) {
      fail(errors, null)
      return
    }

    setFailure(null)
    setSubmitting(true)
    try {
      await chooseAccountType(values)
      await onChosen(values.accountType)
    } catch (error) {
      setSubmitting(false)
      if (error.code === 'ACCOUNT_TYPE_SET') {
        onTaken()
        return
      }
      if (error.code === 'VALIDATION_FAILED' && error.fields) fail({ ...error.fields }, null)
      else fail({}, requestProblem(error))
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
        <Button type="submit" loading={submitting} loadingLabel={welcome.submitting} className="w-full">
          {welcome.submit}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </form>
    </>
  )
}
