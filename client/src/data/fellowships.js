// Fellowships: the /fellowships listing and its "What's a fellowship?" intro, the filters only
// fellowships have, and how a fellowship's terms read on cards and pages. The ids match
// server/src/constants/fellowships.js.
import { pages } from './pages.js'

// How long a fellowship lasts, in months, and how far ahead its cohort may start.
export const FELLOWSHIP_LIMITS = {
  monthsMin: 6,
  monthsMax: 24,
  startMaxDays: 365,
}

// Who can apply, in the server's order.
export const fellowshipAudiences = [
  { id: 'students', label: 'Final-year students' },
  { id: 'graduates', label: 'Graduates' },
  { id: 'postgraduates', label: 'Postgraduates' },
  { id: 'professionals', label: 'Working professionals' },
]

// The listing's filters: a least monthly stipend in rupees, a length band in months, a cohort
// starting within so many months, and who can apply.
export const fellowshipStipendFilters = [
  { id: '', label: 'Any' },
  { id: '15000', label: '₹15,000+' },
  { id: '20000', label: '₹20,000+' },
  { id: '30000', label: '₹30,000+' },
]
export const fellowshipDurationFilters = [
  { id: '', label: 'Any' },
  { id: '6-12', label: '6 to 12 months' },
  { id: '13-18', label: '13 to 18 months' },
  { id: '19-24', label: '19 to 24 months' },
]
export const fellowshipStartFilters = [
  { id: '', label: 'Any time' },
  { id: '3', label: 'Within 3 months' },
  { id: '6', label: 'Within 6 months' },
]
export const openToFilters = [{ id: '', label: 'Anyone' }, ...fellowshipAudiences]

// A fellowship's terms in words, on cards, the role's page and the moderator's screen.
export const fellowshipTerms = {
  stipend: 'Stipend',
  perMonth: 'a month',
  stipendLine: (stipend) => `${stipend} stipend`,
  length: 'Length',
  months: (count) => `${count} months`,
  starts: 'Cohort starts',
  startsOn: (date) => `Starts ${date}`,
  openTo: 'Who can apply',
  notGiven: 'Not given yet',
}

const jobs = pages.jobs

export const fellowshipsPage = {
  meta: {
    title: 'Fellowships',
    description:
      'Paid fellowships of 6 to 24 months with verified NGOs across India. Filter by stipend, length, cohort start and who can apply.',
  },
  eyebrow: 'Fellowships',
  heading: { lead: 'Grow with a', emphasis: 'cohort' },
  subtext:
    'Paid, full-time programmes of 6 to 24 months with verified NGOs. See the stipend, the length, when the cohort starts and who can apply.',
  intro: {
    heading: 'What’s a fellowship?',
    body: 'A fellowship is a paid programme of 6 to 24 months with an NGO. You join a group of fellows who start on the same day, do real work on the ground, and grow along the way.',
    points: [
      { id: 'stipend', title: 'A monthly stipend', body: 'Every fellowship pays one, so you can give it your full time.' },
      { id: 'cohort', title: 'A cohort', body: 'You start with the other fellows and learn from each other.' },
      { id: 'growth', title: 'Training and mentors', body: 'Most fellowships come with training and a mentor.' },
    ],
    shorter: 'Looking for something shorter?',
    internships: 'See internships',
  },
  search: {
    label: 'Search fellowships',
    placeholder: 'Skill, cause, city or NGO',
    submit: 'Search',
    clear: 'Clear search',
  },
  filters: {
    ...jobs.filters,
    stipend: 'Stipend',
    duration: 'Length',
    starts: 'Cohort starts',
    openTo: 'Who can apply',
  },
  results: {
    label: 'Results',
    count: (total) => `${total.toLocaleString('en-IN')} ${total === 1 ? 'fellowship' : 'fellowships'}`,
    range: jobs.results.range,
    loading: 'Loading fellowships',
  },
  empty: {
    heading: { lead: 'No fellowships', emphasis: 'match' },
    body: 'Try a lower stipend, another length, or fewer filters.',
    action: 'Clear filters',
  },
  error: {
    heading: { lead: 'The loom', emphasis: 'stalled' },
    body: 'We could not load fellowships just now. Check your connection and try again.',
    action: 'Try again',
  },
}

// A fellowship's own page, where it differs from a job's.
export const fellowshipDetail = {
  back: 'All fellowships',
  related: { lead: 'More fellowships in', all: (cause) => `See all ${cause} fellowships` },
  notFound: {
    meta: {
      title: 'Fellowship not found',
      description: 'This fellowship has closed or moved. Browse other open fellowships on HireNGO.',
    },
    heading: { lead: 'This fellowship has', emphasis: 'moved on' },
    body: 'It may have closed a while ago or been taken down. There are plenty more to explore.',
    action: 'Browse fellowships',
  },
}
