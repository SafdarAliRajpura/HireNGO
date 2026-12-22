import { jobTypes, workModes } from '../../data/jobOptions.js'
import { pages } from '../../data/pages.js'
import CauseChips from './CauseChips.jsx'
import ChoiceChips from './ChoiceChips.jsx'
import CitySelect from './CitySelect.jsx'

const copy = pages.jobs.filters

const TYPES = [{ id: '', label: copy.allTypes }, ...jobTypes]
const MODES = [{ id: '', label: copy.anyMode }, ...workModes]

/**
 * The sidebar's filters, one under another: cause chips, the city, the type and the work mode.
 * Every change calls onChange({ key: value }); an empty value clears that filter. category is a
 * list of cause ids.
 */
export default function JobFilters({ filters, onChange }) {
  return (
    <div className="space-y-7">
      <CauseChips
        selected={filters.category}
        onChange={(category) => onChange({ category })}
        legend={copy.causes}
        allLabel={copy.allCauses}
      />
      <CitySelect
        label={copy.city}
        anyLabel={copy.anyCity}
        value={filters.city}
        onChange={(city) => onChange({ city })}
      />
      <ChoiceChips legend={copy.type} options={TYPES} value={filters.type} onChange={(type) => onChange({ type })} />
      <ChoiceChips legend={copy.mode} options={MODES} value={filters.mode} onChange={(mode) => onChange({ mode })} />
    </div>
  )
}
