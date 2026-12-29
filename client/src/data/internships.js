// Internships: the /internships listing, the filters only internships have, and how an
// internship's terms read on cards and pages. The ids match server/src/constants/internships.js.
import { pages } from './pages.js'

// How long an internship lasts, and the most it may last, in weeks or months.
export const durationUnits = [
  { value: 'weeks', label: 'Weeks' },
  { value: 'months', label: 'Months' },
]
export const INTERNSHIP_LIMITS = {
  weeks: { min: 1, max: 52 },
  months: { min: 1, max: 12 },
  creditsMax: 30,
}

// The listing's stipend filter: any, paid, unpaid or a least monthly stipend in rupees.
export const stipendFilters = [
  { id: '', label: 'Any' },
  { id: 'paid', label: 'Paid' },
  { id: 'unpaid', label: 'Unpaid' },
  { id: '5000', label: '₹5,000+' },
  { id: '10000', label: '₹10,000+' },
  { id: '20000', label: '₹20,000+' },
]

// The listing's length filter, in months.
export const durationFilters = [
  { id: '', label: 'Any' },
  { id: 'up-to-1', label: 'Up to 1 month' },
  { id: '1-3', label: '1 to 3 months' },
  { id: '3-6', label: '3 to 6 months' },
  { id: '6-12', label: '6 to 12 months' },
]

// The credit filter: any internship, or only those that offer academic credit.
export const creditFilters = [
  { id: '', label: 'Any' },
  { id: 'yes', label: 'Offers credit' },
]

// An internship's terms in words, on cards, the role's page and the moderator's screen.
export const internshipTerms = {
  stipend: 'Stipend',
  perMonth: 'a month',
  stipendLine: (stipend) => `${stipend} stipend`,
  unpaid: 'Unpaid',
  unpaidLong: 'Unpaid internship',
  duration: 'Length',
  units: {
    weeks: (count) => (count === 1 ? 'week' : 'weeks'),
    months: (count) => (count === 1 ? 'month' : 'months'),
  },
  credit: 'Academic credit',
  credits: (count) => `${count} academic ${count === 1 ? 'credit' : 'credits'}`,
  // Beside the label "Academic credit", in the apply card and on the moderator's screen.
  creditsShort: (count) => `${count} ${count === 1 ? 'credit' : 'credits'}`,
  creditOffered: 'Offered',
  creditNotOffered: 'Not offered',
  lengthNotGiven: 'Length not given yet',
}

const jobs = pages.jobs

export const internshipsPage = {
  meta: {
    title: 'Internships',
    description:
      'Paid and unpaid internships with verified NGOs across India. Filter by stipend, academic credit, length, cause and city.',
  },
  eyebrow: 'Internships',
  heading: { lead: 'Learn by', emphasis: 'doing good' },
  subtext:
    'Internships with verified NGOs for students and recent graduates. See the stipend, the length and whether it counts for academic credit before you apply.',
  search: {
    label: 'Search internships',
    placeholder: 'Skill, cause, city or NGO',
    submit: 'Search',
    clear: 'Clear search',
  },
  filters: {
    ...jobs.filters,
    stipend: 'Stipend',
    credit: 'Academic credit',
    duration: 'Length',
  },
  results: {
    label: 'Results',
    count: (total) => `${total.toLocaleString('en-IN')} ${total === 1 ? 'internship' : 'internships'}`,
    range: jobs.results.range,
    loading: 'Loading internships',
  },
  empty: {
    heading: { lead: 'No internships', emphasis: 'match' },
    body: 'Try a lower stipend, another length, or fewer filters.',
    action: 'Clear filters',
  },
  error: {
    heading: { lead: 'The loom', emphasis: 'stalled' },
    body: 'We could not load internships just now. Check your connection and try again.',
    action: 'Try again',
  },
}

// An internship's own page, where it differs from a job's.
export const internshipDetail = {
  back: 'All internships',
  related: { lead: 'More internships in', all: (cause) => `See all ${cause} internships` },
  notFound: {
    meta: {
      title: 'Internship not found',
      description: 'This internship has closed or moved. Browse other open internships on HireNGO.',
    },
    heading: { lead: 'This internship has', emphasis: 'moved on' },
    body: 'It may have closed a while ago or been taken down. There are plenty more to explore.',
    action: 'Browse internships',
  },
}
