import { Building2, Save, UserRound } from 'lucide-react'
import { useState } from 'react'
import KitSection from '../../components/dev/KitSection.jsx'
import SummaryDemo from '../../components/dev/SummaryDemo.jsx'
import Button from '../../components/forms/Button.jsx'
import CheckboxField from '../../components/forms/CheckboxField.jsx'
import ChoiceCards from '../../components/forms/ChoiceCards.jsx'
import PasswordField from '../../components/forms/PasswordField.jsx'
import SelectField from '../../components/forms/SelectField.jsx'
import TextAreaField from '../../components/forms/TextAreaField.jsx'
import TextField from '../../components/forms/TextField.jsx'
import { categories } from '../../data/categories.js'
import { formKit } from '../../data/formKit.js'
import usePageMeta from '../../hooks/usePageMeta.js'

const ICONS = { UserRound, Building2 }
const ACCOUNT_TYPES = formKit.accountTypes.map((type) => ({ ...type, icon: ICONS[type.icon] }))
const CAUSES = categories.map((cause) => ({ value: cause.id, label: cause.label }))
const { fields, buttons } = formKit

/** /dev/forms (development only): every form component in each of its states. */
export default function FormKit() {
  usePageMeta(formKit.meta)
  const [about, setAbout] = useState('')
  const [accountType, setAccountType] = useState('talent')
  const [updates, setUpdates] = useState(true)

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <header>
        <p className="text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">{formKit.eyebrow}</p>
        <h1 className="mt-3 text-[clamp(2.25rem,5vw,3.25rem)] leading-tight">
          {formKit.heading.lead} <em>{formKit.heading.emphasis}</em>
        </h1>
        <p className="mt-3 max-w-2xl text-fg-muted">{formKit.intro}</p>
      </header>

      <KitSection title={formKit.sections.text}>
        <TextField label={fields.name.label} hint={fields.name.hint} placeholder={fields.name.placeholder} />
        <TextField label={fields.email.label} type="email" defaultValue={fields.email.value} error={fields.email.error} />
        <TextField label={fields.phone.label} type="tel" hint={fields.phone.hint} optional />
        <TextField label={fields.disabled.label} defaultValue={fields.disabled.value} disabled />
        <PasswordField label={fields.password.label} hint={fields.password.hint} autoComplete="new-password" />
        <SelectField label={fields.cause.label} options={CAUSES} defaultValue="" />
        <TextAreaField
          label={fields.about.label}
          hint={fields.about.hint}
          maxLength={280}
          value={about}
          onChange={(event) => setAbout(event.target.value)}
          className="md:col-span-2"
        />
        <SelectField label={fields.city.label} options={formKit.cities} defaultValue="" error={fields.city.error} />
      </KitSection>

      <KitSection title={formKit.sections.choices}>
        <ChoiceCards
          name="kit-choice"
          legend={fields.accountType.legend}
          hint={fields.accountType.hint}
          options={ACCOUNT_TYPES}
          value={accountType}
          onChange={setAccountType}
          className="md:col-span-2"
        />
        <ChoiceCards
          name="kit-choice-error"
          legend={fields.accountType.legend}
          error={fields.accountType.error}
          options={ACCOUNT_TYPES}
          value=""
          onChange={() => {}}
          className="md:col-span-2"
        />
        <CheckboxField
          label={fields.updates.label}
          hint={fields.updates.hint}
          checked={updates}
          onChange={(event) => setUpdates(event.target.checked)}
        />
        <CheckboxField label={fields.terms.label} error={fields.terms.error} />
      </KitSection>

      <section className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
        <h2 className="font-sans text-lg font-bold tracking-normal">{formKit.sections.buttons}</h2>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button icon={Save}>{buttons.primary}</Button>
          <Button variant="secondary">{buttons.secondary}</Button>
          <Button variant="quiet">{buttons.quiet}</Button>
          <Button loading loadingLabel={buttons.loading}>
            {buttons.primary}
          </Button>
          <Button disabled>{buttons.disabled}</Button>
        </div>
      </section>

      <SummaryDemo />
    </div>
  )
}
