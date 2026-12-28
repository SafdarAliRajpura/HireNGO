import { Building2, Landmark, LockKeyhole, Users } from 'lucide-react'
import { ngoOnboarding } from '../../data/ngoOnboarding.js'
import { orgProfile } from '../../data/orgProfile.js'
import { indianStates } from '../../data/places.js'
import { ORG_DESCRIPTION_MAX_LENGTH } from '../../lib/ngoOrganization.js'
import { ORG_MISSION_MAX_LENGTH, SOCIAL_NETWORK_IDS } from '../../lib/orgProfile.js'
import { ORG_SDGS_MAX } from '../../lib/sdgs.js'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import SelectField from '../forms/SelectField.jsx'
import TextAreaField from '../forms/TextAreaField.jsx'
import TextField from '../forms/TextField.jsx'
import LogoField from '../ngoOnboarding/LogoField.jsx'
import CausesStep from '../onboarding/CausesStep.jsx'
import SdgPicker from '../sdg/SdgPicker.jsx'
import ImpactField from './ImpactField.jsx'
import StatesField from './StatesField.jsx'

// The fields onboarding also asks for keep its labels.
const onboarding = ngoOnboarding.steps[0]
const ICONS = { Landmark, Users, Building2 }
const LEGAL_TYPES = onboarding.legalType.options.map((option) => ({ ...option, icon: ICONS[option.icon] }))
const STATES = indianStates.map((state) => ({ value: state, label: state }))

/**
 * The fields of one profile section while it is being edited. draft: the section's draft (see
 * sectionDraft); onChange(patch) merges a change into it. errors and idFor are keyed as the
 * server keys fields ("name", "impact.0.value", "social.facebook"). The logo is a file, so it
 * has its own handlers.
 */
export default function ProfileSectionFields({ sectionId, draft, org, errors, idFor, onChange, onPickLogo, onRemoveLogo }) {
  const copy = orgProfile.sections[sectionId]
  const text = (field, labels = onboarding[field]) => ({
    id: idFor(field),
    name: field,
    label: labels.label,
    hint: labels.hint,
    error: errors[field],
    value: draft[field],
    onChange: (event) => onChange({ [field]: event.target.value }),
  })

  switch (sectionId) {
    case 'basics':
      return (
        <>
          <TextField {...text('name')} autoComplete="organization" />
          <ChoiceCards
            id={idFor('legalType')}
            name="legalType"
            legend={onboarding.legalType.legend}
            error={errors.legalType}
            options={LEGAL_TYPES}
            value={draft.legalType}
            onChange={(legalType) => onChange({ legalType })}
            columns={1}
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField {...text('city')} autoComplete="address-level2" />
            <SelectField
              id={idFor('state')}
              name="state"
              label={onboarding.state.label}
              error={errors.state}
              autoComplete="address-level1"
              options={STATES}
              value={draft.state}
              onChange={(event) => onChange({ state: event.target.value })}
            />
          </div>
          <TextField {...text('foundedYear')} optional className="max-w-xs" inputMode="numeric" autoComplete="off" maxLength={4} />
        </>
      )

    case 'logo':
      return (
        <LogoField
          copy={copy.field}
          id={idFor('logo')}
          orgName={org.name}
          saved={org.logo}
          change={draft}
          onPick={onPickLogo}
          onRemove={onRemoveLogo}
          error={errors.logo}
        />
      )

    case 'story':
      return (
        <>
          <TextAreaField {...text('mission', copy.mission)} optional rows={2} maxLength={ORG_MISSION_MAX_LENGTH} />
          <TextAreaField {...text('description', copy.description)} rows={6} maxLength={ORG_DESCRIPTION_MAX_LENGTH} />
        </>
      )

    case 'reach':
      return (
        <>
          <CausesStep
            copy={onboarding.causes}
            id={idFor('causes')}
            value={draft.causes}
            onChange={(causes) => onChange({ causes })}
            error={errors.causes}
          />
          <SdgPicker
            id={idFor('sdgs')}
            legend={copy.sdgs.legend}
            hint={copy.sdgs.hint}
            value={draft.sdgs}
            onChange={(sdgs) => onChange({ sdgs })}
            error={errors.sdgs}
            max={ORG_SDGS_MAX}
          />
          <StatesField
            copy={copy.statesServed}
            id={idFor('statesServed')}
            value={draft.statesServed}
            onChange={(statesServed) => onChange({ statesServed })}
            error={errors.statesServed}
          />
        </>
      )

    case 'impact':
      return <ImpactField copy={copy} rows={draft.impact} onChange={(impact) => onChange({ impact })} errors={errors} idFor={idFor} />

    case 'links':
      return (
        <>
          <TextField {...text('website')} optional type="url" inputMode="url" autoComplete="url" spellCheck={false} />
          {SOCIAL_NETWORK_IDS.map((network) => (
            <TextField
              key={network}
              id={idFor(`social.${network}`)}
              name={`social-${network}`}
              label={copy.social[network].label}
              hint={copy.social[network].hint}
              error={errors[`social.${network}`]}
              optional
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={draft.social[network]}
              onChange={(event) => onChange({ social: { ...draft.social, [network]: event.target.value } })}
            />
          ))}
        </>
      )

    case 'contact':
      return (
        <>
          <p className="flex items-start gap-2 text-sm text-fg-muted">
            <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-ink" />
            {onboarding.contactNote}
          </p>
          <TextField {...text('email')} type="email" autoComplete="email" spellCheck={false} />
          <TextField {...text('phone')} type="tel" autoComplete="tel" />
        </>
      )

    default:
      return null
  }
}
