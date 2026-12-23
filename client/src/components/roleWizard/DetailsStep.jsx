import { roleWizard } from '../../data/roleWizard.js'
import TextAreaField from '../forms/TextAreaField.jsx'
import SkillChips from './SkillChips.jsx'

const fields = roleWizard.fields

// The lists written one item a line (the description, a paragraph a block), in page order.
const LISTS = [
  { field: 'description', rows: 6, optional: true },
  { field: 'responsibilities', rows: 5 },
  { field: 'requirements', rows: 4, optional: true },
]

/** Step 2: about the role, its responsibilities and requirements, skills, and benefits. */
export default function DetailsStep({ form, errors, idOf, onChange }) {
  const list = ({ field, rows, optional = false }) => (
    <TextAreaField
      key={field}
      id={idOf(field)}
      label={fields[field].label}
      hint={fields[field].hint}
      error={errors[field]}
      optional={optional}
      name={field}
      rows={rows}
      value={form[field]}
      onChange={(event) => onChange(field, event.target.value)}
    />
  )

  return (
    <div className="space-y-8">
      {LISTS.map(list)}
      <SkillChips id={idOf('skills')} skills={form.skills} error={errors.skills} onChange={(skills) => onChange('skills', skills)} />
      {list({ field: 'benefits', rows: 3, optional: true })}
    </div>
  )
}
