import InternshipFilters from '../components/jobs/InternshipFilters.jsx'
import RoleListing from '../components/jobs/RoleListing.jsx'
import { internshipsPage } from '../data/internships.js'
import { internshipListing } from '../lib/internshipFilters.js'

/**
 * Internships: search and filter open internships by stipend, academic credit and length as well
 * as cause, place and work mode. The results come from GET /api/v1/internships, and each card
 * opens the internship's page at /internships/:slug.
 */
export default function Internships() {
  return <RoleListing page={internshipsPage} listing={internshipListing} Filters={InternshipFilters} />
}
