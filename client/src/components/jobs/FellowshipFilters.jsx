import {
  fellowshipDurationFilters,
  fellowshipStartFilters,
  fellowshipStipendFilters,
  fellowshipsPage,
  openToFilters,
} from '../../data/fellowships.js'
import { commitments, workModes } from '../../data/jobOptions.js'
import { FELLOWSHIP_TYPE } from '../../lib/fellowshipFilters.js'
import { citiesApiPath, statesApiPath } from '../../lib/jobFilters.js'
import SdgSelect from '../sdg/SdgSelect.jsx'
import CauseChips from './CauseChips.jsx'
import ChoiceChips from './ChoiceChips.jsx'
import PlaceSelect from './PlaceSelect.jsx'

const copy = fellowshipsPage.filters

const COMMITMENTS = [
  { id: '', label: copy.anyCommitment },
  ...Object.entries(commitments).map(([id, label]) => ({ id, label })),
]
const MODES = [{ id: '', label: copy.anyMode }, ...workModes]

/**
 * The fellowships listing's filters, one under another: cause chips, the UN goal, the state and
 * city (only places with open fellowships), then the stipend, length, cohort start and who can
 * apply, the commitment and the work mode. Every change calls onChange({ key: value }); an empty
 * value clears that filter. Picking another state clears the city, which may be in a different state.
 */
export default function FellowshipFilters({ filters, onChange }) {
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
          path={statesApiPath(FELLOWSHIP_TYPE)}
          listKey="states"
        />
        <PlaceSelect
          label={copy.city}
          anyLabel={copy.anyCity}
          value={filters.city}
          onChange={(city) => onChange({ city })}
          path={citiesApiPath(filters.state, FELLOWSHIP_TYPE)}
          listKey="cities"
        />
      </div>
      <ChoiceChips
        legend={copy.stipend}
        options={fellowshipStipendFilters}
        value={filters.stipend}
        onChange={(stipend) => onChange({ stipend })}
      />
      <ChoiceChips
        legend={copy.duration}
        options={fellowshipDurationFilters}
        value={filters.duration}
        onChange={(duration) => onChange({ duration })}
      />
      <ChoiceChips
        legend={copy.starts}
        options={fellowshipStartFilters}
        value={filters.starts}
        onChange={(starts) => onChange({ starts })}
      />
      <ChoiceChips legend={copy.openTo} options={openToFilters} value={filters.openTo} onChange={(openTo) => onChange({ openTo })} />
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
