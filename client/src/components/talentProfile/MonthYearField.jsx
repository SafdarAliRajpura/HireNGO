import { talentProfile } from '../../data/talentProfile.js'
import { describedBy } from '../forms/fieldStyles.js'
import FieldMessage from '../forms/FieldMessage.jsx'
import SelectField from '../forms/SelectField.jsx'
import TextField from '../forms/TextField.jsx'

const MONTHS = talentProfile.months.map((label, index) => ({ value: String(index + 1), label }))

/**
 * A month and a year under one legend, such as when a role started. One message covers both,
 * so it sits under the legend. id goes on the month list, which an error summary links to.
 * value: { month: '4', year: '2021' }; onChange(patch) gets { month } or { year }.
 */
export default function MonthYearField({ id, legend, value, onChange, error }) {
  const errorId = error ? `${id}-error` : null
  const invalid = error ? true : undefined

  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-semibold text-fg">{legend}</legend>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_6.5rem] gap-3">
        <SelectField
          id={id}
          label={talentProfile.month}
          options={MONTHS}
          value={value.month}
          onChange={(event) => onChange({ month: event.target.value })}
          aria-invalid={invalid}
          aria-describedby={describedBy(errorId)}
          className="[&>label]:font-normal [&>label]:text-fg-muted"
        />
        <TextField
          id={`${id}-year`}
          label={talentProfile.year}
          value={value.year}
          onChange={(event) => onChange({ year: event.target.value })}
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          aria-invalid={invalid}
          aria-describedby={describedBy(errorId)}
          className="[&>label]:font-normal [&>label]:text-fg-muted"
        />
      </div>
    </fieldset>
  )
}
