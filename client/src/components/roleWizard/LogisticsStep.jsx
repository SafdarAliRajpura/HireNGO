import { Ban, Building2, IndianRupee, Laptop, Shuffle } from 'lucide-react'
import { durationUnits } from '../../data/internships.js'
import { commitments } from '../../data/jobOptions.js'
import { indianStates } from '../../data/places.js'
import { roleWizard } from '../../data/roleWizard.js'
import { ROLE_LIMITS, addDays } from '../../lib/roleWizard.js'
import { describedBy } from '../forms/fieldStyles.js'
import CheckboxField from '../forms/CheckboxField.jsx'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'
import SelectField from '../forms/SelectField.jsx'
import TextField from '../forms/TextField.jsx'
import FellowshipTerms from './FellowshipTerms.jsx'

const fields = roleWizard.fields
const MODE_ICONS = { 'on-site': Building2, hybrid: Shuffle, remote: Laptop }
const modeOptions = fields.mode.options.map((option) => ({ ...option, icon: MODE_ICONS[option.value] }))
const commitmentOptions = Object.entries(commitments).map(([value, label]) => ({ value, label }))
const stateOptions = indianStates.map((state) => ({ value: state, label: state }))
const intern = fields.internship
const PAID_ICONS = { paid: IndianRupee, unpaid: Ban }
const paidOptions = intern.paid.options.map((option) => ({ ...option, icon: PAID_ICONS[option.value] }))
// Two fields side by side from sm, their inputs lined up whatever the length of their hints.
const PAIR = 'grid gap-6 sm:grid-cols-2 sm:items-end'

/**
 * Step 3: where the work happens (a city and state unless it is remote), the commitment and
 * hours, openings, the closing date, pay for a paid job, an internship's stipend, length and
 * academic credit or a fellowship's terms (FellowshipTerms), the CV box and the apply email.
 */
export default function LogisticsStep({ form, errors, idOf, today, onChange }) {
  const text = (field) => ({
    id: idOf(field),
    name: field,
    value: form[field],
    error: errors[field],
    onChange: (event) => onChange(field, event.target.value),
  })
  const payHintId = `${idOf('pay')}-hint`
  const durationHintId = `${idOf('durationLegend')}-hint`

  return (
    <div className="space-y-8">
      <ChoiceCards
        id={idOf('mode')}
        name="mode"
        legend={fields.mode.legend}
        options={modeOptions}
        value={form.mode}
        onChange={(value) => onChange('mode', value)}
        error={errors.mode}
        columns={1}
      />

      {form.mode && form.mode !== 'remote' && (
        <div className={PAIR}>
          <TextField {...text('city')} label={fields.city.label} autoComplete="address-level2" />
          <SelectField {...text('state')} label={fields.state.label} options={stateOptions} autoComplete="address-level1" />
        </div>
      )}

      <div className={PAIR}>
        <SelectField {...text('commitment')} label={fields.commitment.label} options={commitmentOptions} />
        <TextField
          {...text('hoursPerWeek')}
          label={fields.hoursPerWeek.label}
          hint={fields.hoursPerWeek.hint}
          optional
          inputMode="numeric"
          autoComplete="off"
        />
      </div>

      <div className={PAIR}>
        <TextField {...text('openings')} label={fields.openings.label} hint={fields.openings.hint} inputMode="numeric" autoComplete="off" />
        <TextField
          {...text('deadline')}
          type="date"
          label={fields.deadline.label}
          hint={fields.deadline.hint}
          min={addDays(today, ROLE_LIMITS.deadlineMinDays)}
          max={addDays(today, ROLE_LIMITS.deadlineMaxDays)}
        />
      </div>

      {form.type === 'job' && (
        <fieldset aria-describedby={describedBy(payHintId)}>
          <legend className="text-sm font-semibold text-fg">{fields.pay.legend}</legend>
          <FieldMessage id={payHintId}>{fields.pay.hint}</FieldMessage>
          <div className="mt-3 grid gap-6 sm:grid-cols-3 sm:items-end">
            <TextField {...text('payMin')} label={fields.pay.min} inputMode="numeric" autoComplete="off" />
            <TextField {...text('payMax')} label={fields.pay.max} optional inputMode="numeric" autoComplete="off" />
            <SelectField {...text('payPeriod')} label={fields.pay.period} options={fields.pay.periods} placeholder={false} />
          </div>
        </fieldset>
      )}

      {form.type === 'internship' && (
        <>
          <ChoiceCards
            id={idOf('internPaid')}
            name="internPaid"
            legend={intern.paid.legend}
            options={paidOptions}
            value={form.internPaid}
            onChange={(value) => onChange('internPaid', value)}
            error={errors.internPaid}
          />
          {form.internPaid === 'paid' && (
            <TextField
              {...text('stipend')}
              label={intern.stipend.label}
              hint={intern.stipend.hint}
              inputMode="numeric"
              autoComplete="off"
              className="sm:max-w-xs"
            />
          )}

          <fieldset aria-describedby={describedBy(durationHintId)}>
            <legend className="text-sm font-semibold text-fg">{intern.duration.legend}</legend>
            <FieldMessage id={durationHintId}>{intern.duration.hint}</FieldMessage>
            <div className={`mt-3 ${PAIR}`}>
              <TextField {...text('duration')} label={intern.duration.label} inputMode="numeric" autoComplete="off" />
              <SelectField
                {...text('durationUnit')}
                label={intern.duration.unit}
                options={durationUnits}
                placeholder={false}
              />
            </div>
          </fieldset>

          <div className="space-y-4">
            <CheckboxField
              id={idOf('credit')}
              name="credit"
              label={intern.credit.label}
              hint={intern.credit.hint}
              checked={form.credit}
              onChange={(event) => onChange('credit', event.target.checked)}
            />
            {form.credit && (
              <TextField
                {...text('credits')}
                label={intern.credits.label}
                hint={intern.credits.hint}
                optional
                inputMode="numeric"
                autoComplete="off"
                className="sm:max-w-xs"
              />
            )}
          </div>
        </>
      )}

      {form.type === 'fellowship' && (
        <FellowshipTerms form={form} errors={errors} idOf={idOf} today={today} onChange={onChange} />
      )}

      <CheckboxField
        id={idOf('requiresCv')}
        name="requiresCv"
        label={fields.requiresCv.label}
        hint={fields.requiresCv.hint}
        checked={form.requiresCv}
        onChange={(event) => onChange('requiresCv', event.target.checked)}
      />

      <TextField
        {...text('applyEmail')}
        type="email"
        label={fields.applyEmail.label}
        hint={fields.applyEmail.hint}
        autoComplete="email"
        spellCheck={false}
      />
    </div>
  )
}
