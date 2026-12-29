import FellowshipFilters from '../components/jobs/FellowshipFilters.jsx'
import FellowshipIntro from '../components/jobs/FellowshipIntro.jsx'
import RoleListing from '../components/jobs/RoleListing.jsx'
import { fellowshipsPage } from '../data/fellowships.js'
import { fellowshipListing } from '../lib/fellowshipFilters.js'

/**
 * Fellowships: what a fellowship is, then search and filter open fellowships by stipend, length,
 * cohort start and who can apply as well as cause, place and work mode. The results come from
 * GET /api/v1/fellowships, and each card opens the fellowship's page at /fellowships/:slug.
 */
export default function Fellowships() {
  return (
    <RoleListing page={fellowshipsPage} listing={fellowshipListing} Filters={FellowshipFilters} intro={<FellowshipIntro />} />
  )
}
