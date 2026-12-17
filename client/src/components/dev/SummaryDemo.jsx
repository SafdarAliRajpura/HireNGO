import { Building2, UserRound } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { formKit } from '../../data/formKit.js'
import Button from '../forms/Button.jsx'
import CheckboxField from '../forms/CheckboxField.jsx'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import ErrorSummary from '../forms/ErrorSummary.jsx'
import TextField from '../forms/TextField.jsx'

const ICONS = { UserRound, Building2 }
const ACCOUNT_TYPES = formKit.accountTypes.map((type) => ({ ...type, icon: ICONS[type.icon] }))
const { fields, demo } = formKit

/** A small form that shows the error summary at work. */
export default function SummaryDemo() {
  const ids = { name: useId(), accountType: useId(), age: useId() }
  const summaryRef = useRef(null)
  const [values, setValues] = useState({ name: '', accountType: '', age: false })
  const [errors, setErrors] = useState({})
  const [attempts, setAttempts] = useState(0)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (attempts > 0) summaryRef.current?.focus()
  }, [attempts])

  function handleSubmit(event) {
    event.preventDefault()
    const next = {}
    if (!values.name.trim()) next.name = demo.errors.name
    if (!values.accountType) next.accountType = demo.errors.accountType
    if (!values.age) next.age = demo.errors.age
    setErrors(next)
    setSent(Object.keys(next).length === 0)
    if (Object.keys(next).length > 0) setAttempts((count) => count + 1)
  }

  const summary = Object.entries(errors).map(([field, message]) => ({ id: ids[field], message }))

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
      <h2 className="font-sans text-lg font-bold tracking-normal">{formKit.sections.demo}</h2>
      <p className="mt-1 text-sm text-fg-muted">{demo.intro}</p>
      <ErrorSummary ref={summaryRef} errors={summary} className="mt-6" />
      <form noValidate onSubmit={handleSubmit} className="mt-6 max-w-xl space-y-6">
        <TextField
          id={ids.name}
          label={fields.name.label}
          autoComplete="name"
          value={values.name}
          onChange={(event) => setValues({ ...values, name: event.target.value })}
          error={errors.name}
        />
        <ChoiceCards
          id={ids.accountType}
          name="kit-account-type"
          legend={fields.accountType.legend}
          options={ACCOUNT_TYPES}
          value={values.accountType}
          onChange={(accountType) => setValues({ ...values, accountType })}
          error={errors.accountType}
        />
        <CheckboxField
          id={ids.age}
          label={fields.age.label}
          checked={values.age}
          onChange={(event) => setValues({ ...values, age: event.target.checked })}
          error={errors.age}
        />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit">{demo.submit}</Button>
          <p role="status" className="text-sm font-semibold text-leaf">
            {sent ? demo.sent : ''}
          </p>
        </div>
      </form>
    </section>
  )
}
