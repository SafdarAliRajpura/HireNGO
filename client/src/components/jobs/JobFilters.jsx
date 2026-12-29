import { commitments, jobTypes, workModes } from '../../data/jobOptions.js'
import { pages } from '../../data/pages.js'
import { citiesApiPath, statesApiPath } from '../../lib/jobFilters.js'
import SdgSelect from '../sdg/SdgSelect.jsx'
import CauseChips from './CauseChips.jsx'
import ChoiceChips from './ChoiceChips.jsx'
import PlaceSelect from './PlaceSelect.jsx'

const copy = pages.jobs.filters

const TYPES = [{ id: '', label: copy.allTypes }, ...jobTypes]
const COMMITMENTS = [
  { id: '', label: copy.anyCommitment },
  ...Object.entries(commitments).map(([id, label]) => ({ id, label })),
]
const MODES = [{ id: '', label: copy.anyMode }, ...workModes]

/**
 * The sidebar's filters, one under another: cause chips, the UN goal, the state, the city (only
 * the state's cities once a state is picked), the type, the commitment and the work mode. Every
 * change calls onChange({ key: value }); an empty value clears that filter. category is a list
 * of cause ids. Picking another state clears the city, which may be in a different state.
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
      <div className="space-y-4">
        <SdgSelect label={copy.sdg} value={filters.sdg} onChange={(sdg) => onChange({ sdg })} />
        <PlaceSelect
          label={copy.state}
          anyLabel={copy.anyState}
          value={filters.state}
          onChange={(state) => onChange({ state, city: '' })}
          path={statesApiPath()}
          listKey="states"
        />
        <PlaceSelect
          label={copy.city}
          anyLabel={copy.anyCity}
          value={filters.city}
          onChange={(city) => onChange({ city })}
          path={citiesApiPath(filters.state)}
          listKey="cities"
        />
      </div>
      <ChoiceChips legend={copy.type} options={TYPES} value={filters.type} onChange={(type) => onChange({ type })} />
      <ChoiceChips
        legend={copy.commitment}
        options={COMMITMENTS}
        value={filters.commitment}
        onChange={(commitment) => onChange({ commitment })}
      />
      <ChoiceChips legend={copy.mode} options={MODES} value={filters.mode} onChange={(mode) => onChange({ mode })} />
    </div>
  )
}
