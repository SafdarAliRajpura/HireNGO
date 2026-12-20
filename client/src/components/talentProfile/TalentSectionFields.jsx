import { onboarding } from '../../data/onboarding.js'
import { talentProfile } from '../../data/talentProfile.js'
import {
  ABOUT_MAX_LENGTH,
  EXPERIENCE_SUMMARY_MAX_LENGTH,
  MAX_EDUCATION,
  MAX_EXPERIENCE,
  MAX_LANGUAGES,
  MAX_LINKS,
  educationRow,
  experienceRow,
  languageRow,
  linkRow,
} from '../../lib/talentProfileEditor.js'
import CheckboxField from '../forms/CheckboxField.jsx'
import SelectField from '../forms/SelectField.jsx'
import TextAreaField from '../forms/TextAreaField.jsx'
import TextField from '../forms/TextField.jsx'
import AvailabilityStep from '../onboarding/AvailabilityStep.jsx'
import CausesStep from '../onboarding/CausesStep.jsx'
import IntentStep from '../onboarding/IntentStep.jsx'
import SkillsStep from '../onboarding/SkillsStep.jsx'
import CvField from './CvField.jsx'
import MonthYearField from './MonthYearField.jsx'
import RowListField from './RowListField.jsx'

// The parts onboarding also asks about keep its copy.
const [intentCopy, , skillsCopy, availabilityCopy] = onboarding.steps
const sections = talentProfile.sections
const LEVELS = sections.skills.levels

/**
 * The fields of one profile section while it is being edited. draft: the section's draft (see
 * sectionDraft); onChange(patch) merges a change into it. errors and idFor are keyed as
 * validateSection keys them ("name", "experience.0.start", "hours"). The CV is a file, so it has
 * its own handlers. profile: the saved profile (the causes suggest skills).
 */
export default function TalentSectionFields({ sectionId, draft, profile, errors, idFor, onChange, onPickCv, onRemoveCv }) {
  const copy = sections[sectionId]
  // A text field of a list's row: its id and error are keyed as the server keys them.
  const rowText = (list, index, row, update, field, labels) => ({
    id: idFor(`${list}.${index}.${field}`),
    label: labels.label,
    hint: labels.hint,
    error: errors[`${list}.${index}.${field}`],
    value: row[field],
    onChange: (event) => update({ [field]: event.target.value }),
    autoComplete: 'off',
  })
  const listProps = (list, rows, max, newRow, firstField) => ({
    list,
    rows,
    max,
    newRow,
    firstField,
    errors,
    idFor,
    onChange: (next) => onChange({ [list]: next }),
  })

  switch (sectionId) {
    case 'basics':
      return (
        <>
          <TextField
            id={idFor('name')}
            name="name"
            label={copy.name.label}
            hint={copy.name.hint}
            error={errors.name}
            autoComplete="name"
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
          <TextField
            id={idFor('headline')}
            name="headline"
            label={copy.headline.label}
            hint={copy.headline.hint}
            error={errors.headline}
            optional
            autoComplete="off"
            value={draft.headline}
            onChange={(event) => onChange({ headline: event.target.value })}
          />
        </>
      )

    case 'about':
      return (
        <TextAreaField
          id={idFor('about')}
          name="about"
          label={copy.about.label}
          hint={copy.about.hint}
          error={errors.about}
          optional
          rows={8}
          maxLength={ABOUT_MAX_LENGTH}
          value={draft.about}
          onChange={(event) => onChange({ about: event.target.value })}
        />
      )

    case 'experience':
      return (
        <RowListField
          copy={copy}
          {...listProps('experience', draft.experience, MAX_EXPERIENCE, experienceRow, 'title')}
          columns="@xl:grid-cols-2"
        >
          {(row, index, update) => {
            const at = (field) => `experience.${index}.${field}`
            return (
              <>
                <TextField {...rowText('experience', index, row, update, 'title', copy.role)} />
                <TextField {...rowText('experience', index, row, update, 'organization', copy.organization)} />
                <CheckboxField
                  id={idFor(at('current'))}
                  label={copy.current.label}
                  checked={row.current}
                  onChange={(event) => update({ current: event.target.checked })}
                  className="@xl:col-span-2"
                />
                <MonthYearField
                  id={idFor(at('start'))}
                  legend={copy.start.legend}
                  value={{ month: row.startMonth, year: row.startYear }}
                  onChange={(patch) => update({ ...('month' in patch ? { startMonth: patch.month } : { startYear: patch.year }) })}
                  error={errors[at('start')]}
                />
                {!row.current && (
                  <MonthYearField
                    id={idFor(at('end'))}
                    legend={copy.end.legend}
                    value={{ month: row.endMonth, year: row.endYear }}
                    onChange={(patch) => update({ ...('month' in patch ? { endMonth: patch.month } : { endYear: patch.year }) })}
                    error={errors[at('end')]}
                  />
                )}
                <TextAreaField
                  {...rowText('experience', index, row, update, 'summary', copy.summary)}
                  optional
                  rows={3}
                  maxLength={EXPERIENCE_SUMMARY_MAX_LENGTH}
                  className="@xl:col-span-2"
                />
              </>
            )
          }}
        </RowListField>
      )

    case 'education':
      return (
        <RowListField
          copy={copy}
          {...listProps('education', draft.education, MAX_EDUCATION, educationRow, 'institution')}
          columns="@xl:grid-cols-2"
        >
          {(row, index, update) => (
            <>
              <TextField {...rowText('education', index, row, update, 'institution', copy.institution)} />
              <TextField {...rowText('education', index, row, update, 'qualification', copy.qualification)} />
              <TextField
                {...rowText('education', index, row, update, 'year', copy.year)}
                optional
                inputMode="numeric"
                maxLength={4}
                className="max-w-56"
              />
            </>
          )}
        </RowListField>
      )

    case 'skills': {
      const suggestionsId = `${idFor('languages')}-suggestions`
      return (
        <>
          <SkillsStep
            copy={skillsCopy}
            id={idFor('skill')}
            headingAs="h3"
            skills={draft.skills}
            causes={profile.causes}
            onChange={(skills) => onChange({ skills })}
            text={draft.skillText}
            onTextChange={(skillText) => onChange({ skillText })}
            error={errors.skill ?? draft.skillError}
            onError={(skillError) => onChange({ skillError })}
          />
          <RowListField
            copy={copy.languages}
            {...listProps('languages', draft.languages, MAX_LANGUAGES, languageRow, 'name')}
            columns="@xl:grid-cols-2"
          >
            {(row, index, update) => (
              <>
                <TextField {...rowText('languages', index, row, update, 'name', copy.languages.name)} list={suggestionsId} />
                <SelectField
                  id={idFor(`languages.${index}.level`)}
                  label={copy.languages.level.label}
                  error={errors[`languages.${index}.level`]}
                  options={LEVELS}
                  value={row.level}
                  onChange={(event) => update({ level: event.target.value })}
                />
              </>
            )}
          </RowListField>
          <datalist id={suggestionsId}>
            {copy.suggestions.map((language) => (
              <option key={language} value={language} />
            ))}
          </datalist>
        </>
      )
    }

    case 'looking':
      return (
        <>
          <IntentStep
            copy={intentCopy}
            id={idFor('intents')}
            value={draft.intents}
            onChange={(intents) => onChange({ intents })}
            error={errors.intents}
          />
          <CausesStep
            copy={copy.causes}
            id={idFor('causes')}
            value={draft.causes}
            onChange={(causes) => onChange({ causes })}
            error={errors.causes}
          />
        </>
      )

    case 'availability':
      return (
        <AvailabilityStep
          copy={availabilityCopy}
          ids={{ hours: idFor('hours'), modes: idFor('modes'), city: idFor('city'), state: idFor('state') }}
          draft={draft}
          onChange={(field, value) => onChange({ [field]: value })}
          errors={errors}
        />
      )

    case 'cv':
      return (
        <CvField
          copy={copy.field}
          id={idFor('cv')}
          saved={profile.cv}
          change={draft}
          onPick={onPickCv}
          onRemove={onRemoveCv}
          error={errors.cv}
        />
      )

    case 'links':
      return (
        <RowListField
          copy={copy}
          {...listProps('links', draft.links, MAX_LINKS, linkRow, 'label')}
          columns="@lg:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]"
        >
          {(row, index, update) => (
            <>
              <TextField {...rowText('links', index, row, update, 'label', copy.label)} />
              <TextField
                {...rowText('links', index, row, update, 'url', copy.url)}
                type="url"
                inputMode="url"
                spellCheck={false}
              />
            </>
          )}
        </RowListField>
      )

    default:
      return null
  }
}
