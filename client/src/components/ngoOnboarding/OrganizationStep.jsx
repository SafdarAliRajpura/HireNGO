import { Building2, Landmark, LockKeyhole, Users } from 'lucide-react'
import { indianStates } from '../../data/places.js'
import { ORG_DESCRIPTION_MAX_LENGTH } from '../../lib/ngoOrganization.js'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import SelectField from '../forms/SelectField.jsx'
import TextAreaField from '../forms/TextAreaField.jsx'
import TextField from '../forms/TextField.jsx'
import CausesStep from '../onboarding/CausesStep.jsx'
import LogoField from './LogoField.jsx'

const ICONS = { Landmark, Users, Building2 }
const STATES = indianStates.map((state) => ({ value: state, label: state }))
const SECTION = 'space-y-6'
const SECTION_HEADING = 'text-xl leading-snug'

/**
 * Step 1: the organization's name, legal form, causes, description, website and logo; where it
 * is; and how HireNGO staff can reach it. ids: an id for each field. onChange(field, value)
 * updates one draft field; the logo has its own handlers, as it is sent as a file.
 */
export default function OrganizationStep({ copy, ids, draft, onChange, errors, savedLogo, logo, onPickLogo, onRemoveLogo }) {
  const legalTypes = copy.legalType.options.map((option) => ({ ...option, icon: ICONS[option.icon] }))
  const text = (field) => ({
    id: ids[field],
    label: copy[field].label,
    hint: copy[field].hint,
    error: errors[field],
    name: field,
    value: draft[field],
    onChange: (event) => onChange(field, event.target.value),
  })

  return (
    <div className="space-y-12">
      <section aria-labelledby={`${ids.name}-section`} className={SECTION}>
        <h2 id={`${ids.name}-section`} className={SECTION_HEADING}>
          {copy.sections.about}
        </h2>
        <TextField {...text('name')} autoComplete="organization" />
        <ChoiceCards
          id={ids.legalType}
          name="legalType"
          legend={copy.legalType.legend}
          error={errors.legalType}
          options={legalTypes}
          value={draft.legalType}
          onChange={(value) => onChange('legalType', value)}
          columns={1}
        />
        <CausesStep
          copy={copy.causes}
          id={ids.causes}
          value={draft.causes}
          onChange={(value) => onChange('causes', value)}
          error={errors.causes}
        />
        <TextAreaField {...text('description')} rows={4} maxLength={ORG_DESCRIPTION_MAX_LENGTH} />
        <TextField {...text('website')} optional type="url" inputMode="url" autoComplete="url" spellCheck={false} />
        <LogoField
          copy={copy.logo}
          id={ids.logo}
          orgName={draft.name.trim()}
          saved={savedLogo}
          change={logo}
          onPick={onPickLogo}
          onRemove={onRemoveLogo}
          error={errors.logo}
        />
      </section>

      <section aria-labelledby={`${ids.city}-section`} className={SECTION}>
        <h2 id={`${ids.city}-section`} className={SECTION_HEADING}>
          {copy.sections.place}
        </h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField {...text('city')} autoComplete="address-level2" />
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
        <TextField {...text('foundedYear')} optional className="max-w-xs" inputMode="numeric" autoComplete="off" maxLength={4} />
      </section>

      <section aria-labelledby={`${ids.email}-section`} className={SECTION}>
        <div>
          <h2 id={`${ids.email}-section`} className={SECTION_HEADING}>
            {copy.sections.contact}
          </h2>
          <p className="mt-2 flex items-start gap-2 text-sm text-fg-muted">
            <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-ink" />
            {copy.contactNote}
          </p>
        </div>
        <TextField {...text('email')} type="email" autoComplete="email" spellCheck={false} />
        <TextField {...text('phone')} type="tel" autoComplete="tel" />
      </section>
    </div>
  )
}
