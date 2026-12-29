import { Award, Briefcase, GraduationCap, HandHeart } from 'lucide-react'
import { categories } from '../../data/categories.js'
import { roleWizard } from '../../data/roleWizard.js'
import { ROLE_LIMITS } from '../../lib/roleWizard.js'
import { ROLE_SDGS_MAX } from '../../lib/sdgs.js'
import ChoiceCards from '../forms/ChoiceCards.jsx'
import SelectField from '../forms/SelectField.jsx'
import TextAreaField from '../forms/TextAreaField.jsx'
import TextField from '../forms/TextField.jsx'
import SdgPicker from '../sdg/SdgPicker.jsx'

const fields = roleWizard.fields
const TYPE_ICONS = { job: Briefcase, volunteer: HandHeart, internship: GraduationCap, fellowship: Award }
const typeOptions = fields.type.options.map((option) => ({ ...option, icon: TYPE_ICONS[option.value] }))
const causeOptions = categories.map((cause) => ({ value: cause.id, label: cause.label }))

/** Step 1: paid, volunteer, internship or fellowship, the title, the cause, its UN goals and the one-line summary. */
export default function BasicsStep({ form, errors, idOf, onChange }) {
  return (
    <div className="space-y-8">
      <ChoiceCards
        id={idOf('type')}
        name="type"
        legend={fields.type.legend}
        options={typeOptions}
        value={form.type}
        onChange={(value) => onChange('type', value)}
        error={errors.type}
        columns={1}
      />
      <TextField
        id={idOf('title')}
        label={fields.title.label}
        hint={fields.title.hint}
        error={errors.title}
        name="title"
        autoComplete="off"
        value={form.title}
        onChange={(event) => onChange('title', event.target.value)}
      />
      <SelectField
        id={idOf('category')}
        label={fields.category.label}
        hint={fields.category.hint}
        error={errors.category}
        name="category"
        options={causeOptions}
        value={form.category}
        onChange={(event) => onChange('category', event.target.value)}
      />
      <SdgPicker
        id={idOf('sdgs')}
        legend={fields.sdgs.legend}
        hint={fields.sdgs.hint}
        value={form.sdgs}
        onChange={(value) => onChange('sdgs', value)}
        error={errors.sdgs}
        max={ROLE_SDGS_MAX}
      />
      <TextAreaField
        id={idOf('summary')}
        label={fields.summary.label}
        hint={fields.summary.hint}
        error={errors.summary}
        name="summary"
        rows={2}
        maxLength={ROLE_LIMITS.summary}
        value={form.summary}
        onChange={(event) => onChange('summary', event.target.value)}
      />
    </div>
  )
}
