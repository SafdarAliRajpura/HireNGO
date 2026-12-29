// Labels for the values a job can take. The ids match server/src/constants/jobOptions.js;
// the causes themselves live in categories.js.

export const jobTypes = [
  { id: 'job', label: 'Paid roles', tag: 'Paid' },
  { id: 'volunteer', label: 'Volunteer', tag: 'Volunteer' },
  { id: 'internship', label: 'Internships', tag: 'Internship' },
  { id: 'fellowship', label: 'Fellowships', tag: 'Fellowship' },
]

export const workModes = [
  { id: 'on-site', label: 'On-site' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'remote', label: 'Remote' },
]

export const commitments = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  contract: 'Contract',
  flexible: 'Flexible hours',
}

export const jobSorts = [
  { id: 'newest', label: 'Newest first' },
  { id: 'closing', label: 'Closing soon' },
]

// Read after an amount: "₹28,000 a month".
export const payPeriods = {
  month: 'a month',
  year: 'a year',
}

// Results per page on the listing (the API allows up to 48).
export const JOBS_PER_PAGE = 12

// A closed role's page shows for this many days after it closed (CLOSED_PAGE_DAYS on the server).
export const CLOSED_PAGE_DAYS = 90
