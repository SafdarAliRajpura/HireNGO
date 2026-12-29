import JobFilters from '../components/jobs/JobFilters.jsx'
import RoleListing from '../components/jobs/RoleListing.jsx'
import { pages } from '../data/pages.js'
import { jobListing } from '../lib/jobFilters.js'

/**
 * Jobs and volunteering: search, filter and browse every open role, internships included. The
 * results come from GET /api/v1/opportunities, and each card opens the role's own page.
 */
export default function Jobs() {
  return <RoleListing page={pages.jobs} listing={jobListing} Filters={JobFilters} />
}
