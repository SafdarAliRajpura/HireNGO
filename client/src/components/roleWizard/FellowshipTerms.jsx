import { fellowshipAudiences, FELLOWSHIP_LIMITS } from '../../data/fellowships.js'
import { roleWizard } from '../../data/roleWizard.js'
import { ROLE_LIMITS, addDays, isCalendarDate } from '../../lib/roleWizard.js'
import { describedBy } from '../forms/fieldStyles.js'
import CheckboxField from '../forms/CheckboxField.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'
import TextField from '../forms/TextField.jsx'

const copy = roleWizard.fields.fellowship
// Two fields side by side from sm, their inputs lined up whatever the length of their hints.
const PAIR = 'grid gap-6 sm:grid-cols-2 sm:items-end'

/**
 * A fellowship's terms on the posting wizard's Logistics step, in place of pay: the monthly
 * stipend, the length in months, the day the cohort starts (no earlier than the closing date, no
 * later than a year from today) and who can apply. The first checkbox carries the group's id, so
 * the error summary can link to it.
 */
export default function FellowshipTerms({ form, errors, idOf, today, onChange }) {
  const text = (field) => ({
    id: idOf(field),
    name: field,
    value: form[field],
    error: errors[field],
    onChange: (event) => onChange(field, event.target.value),
  })
  const openToHintId = `${idOf('openTo')}-hint`
  const openToErrorId = errors.openTo ? `${idOf('openTo')}-error` : null
  const earliestStart = isCalendarDate(form.deadline) ? form.deadline : addDays(today, ROLE_LIMITS.deadlineMinDays)

  // Who can apply stays in the usual order, whatever order the boxes are ticked in.
  function toggle(id, checked) {
    const chosen = new Set(form.openTo)
    if (checked) chosen.add(id)
    else chosen.delete(id)
    onChange(
      'openTo',
      fellowshipAudiences.map((audience) => audience.id).filter((audienceId) => chosen.has(audienceId)),
    )
  }

  return (
    <>
      <div className={PAIR}>
        <TextField
          {...text('fellowStipend')}
          label={copy.stipend.label}
          hint={copy.stipend.hint}
          inputMode="numeric"
          autoComplete="off"
        />
        <TextField
          {...text('fellowMonths')}
          label={copy.months.label}
          hint={copy.months.hint}
          inputMode="numeric"
          autoComplete="off"
        />
      </div>

      <TextField
        {...text('cohortStart')}
        type="date"
        label={copy.startDate.label}
        hint={copy.startDate.hint}
        min={earliestStart}
        max={addDays(today, FELLOWSHIP_LIMITS.startMaxDays)}
        className="sm:max-w-xs"
      />

      <fieldset aria-describedby={describedBy(openToHintId, openToErrorId)}>
        <legend className="text-sm font-semibold text-fg">{copy.openTo.legend}</legend>
        <FieldMessage id={openToHintId}>{copy.openTo.hint}</FieldMessage>
        <FieldMessage id={openToErrorId} kind="error">
          {errors.openTo}
        </FieldMessage>
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
          {fellowshipAudiences.map((audience, index) => (
            <CheckboxField
              key={audience.id}
              id={index === 0 ? idOf('openTo') : idOf(`openTo-${audience.id}`)}
              name="openTo"
              value={audience.id}
              label={audience.label}
              checked={form.openTo.includes(audience.id)}
              onChange={(event) => toggle(audience.id, event.target.checked)}
              aria-invalid={errors.openTo ? true : undefined}
            />
          ))}
        </div>
      </fieldset>
    </>
  )
}
