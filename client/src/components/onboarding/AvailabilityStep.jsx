import { workModes } from '../../data/jobOptions.js'
import { indianStates } from '../../data/places.js'
import { toggle } from '../../lib/talentProfile.js'
import FieldMessage from '../forms/FieldMessage.jsx'
import SelectField from '../forms/SelectField.jsx'
import TextField from '../forms/TextField.jsx'
import CheckChip from './CheckChip.jsx'

const STATES = indianStates.map((state) => ({ value: state, label: state }))
const MODE_ORDER = workModes.map((mode) => mode.id)

/**
 * Step 4: hours a week, preferred work modes, and city and state. Every field is optional.
 * ids: { hours, modes, city, state }. onChange(field, value) updates one draft field.
 */
export default function AvailabilityStep({ copy, ids, draft, onChange, errors }) {
  const modesErrorId = errors.modes ? `${ids.modes}-error` : undefined

  return (
    <div className="space-y-8">
      <TextField
        id={ids.hours}
        label={copy.hours.label}
        hint={copy.hours.hint}
        error={errors.hours}
        className="max-w-xs"
        name="hoursPerWeek"
        inputMode="numeric"
        autoComplete="off"
        maxLength={3}
        value={draft.hours}
        onChange={(event) => onChange('hours', event.target.value)}
      />

      <fieldset aria-describedby={[`${ids.modes}-hint`, modesErrorId].filter(Boolean).join(' ')}>
        <legend className="text-sm font-semibold text-fg">{copy.modes.legend}</legend>
        <FieldMessage id={`${ids.modes}-hint`}>{copy.modes.hint}</FieldMessage>
        <FieldMessage id={modesErrorId} kind="error">
          {errors.modes}
        </FieldMessage>
        <div className="mt-3 flex flex-wrap gap-2">
          {workModes.map((mode, index) => (
            <CheckChip
              key={mode.id}
              id={index === 0 ? ids.modes : undefined}
              name="modes"
              value={mode.id}
              label={mode.label}
              checked={draft.modes.includes(mode.id)}
              onChange={(on) => onChange('modes', toggle(draft.modes, mode.id, on, MODE_ORDER))}
            />
          ))}
        </div>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          id={ids.city}
          label={copy.city.label}
          error={errors.city}
          name="city"
          autoComplete="address-level2"
          value={draft.city}
          onChange={(event) => onChange('city', event.target.value)}
        />
        <SelectField
          id={ids.state}
          label={copy.state.label}
          error={errors.state}
          name="state"
          autoComplete="address-level1"
          options={STATES}
          value={draft.state}
          onChange={(event) => onChange('state', event.target.value)}
        />
      </div>
    </div>
  )
}
