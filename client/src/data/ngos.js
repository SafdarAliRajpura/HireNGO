// Copy for the public NGO directory (/ngos) and each NGO's profile (/ngos/:slug). Only verified,
// active NGOs are listed. The badge names are in verificationDecisions.js.

export const NGOS_PER_PAGE = 12

export const ngoDirectory = {
  meta: {
    title: 'NGO directory',
    description:
      'Verified NGOs across India on HireNGO: what each one does, where it works and the roles it has open.',
  },
  eyebrow: 'NGO directory',
  heading: { lead: 'Meet the', emphasis: 'NGOs' },
  subtext:
    'Every NGO here has had its registration checked by our team. See what each one does, where it works and the roles it has open.',
  search: {
    label: 'Search NGOs',
    placeholder: 'Name, city or what they do',
    submit: 'Search',
    clear: 'Clear search',
  },
  filters: {
    label: 'Filters',
    causes: 'Cause',
    allCauses: 'All causes',
    sdg: 'UN goal (SDG)',
    state: 'State',
    anyState: 'Anywhere in India',
    clear: 'Clear filters',
  },
  results: {
    label: 'NGOs',
    count: (total) => `${total.toLocaleString('en-IN')} verified ${total === 1 ? 'NGO' : 'NGOs'}`,
    range: (from, to, total) => `Showing ${from}–${to} of ${total}`,
    loading: 'Loading NGOs',
  },
  empty: {
    heading: { lead: 'No NGOs', emphasis: 'match' },
    body: 'Try fewer words, another cause or anywhere in India.',
    action: 'Clear filters',
  },
  error: {
    heading: { lead: 'The loom', emphasis: 'stalled' },
    body: 'We could not load the NGOs just now. Check your connection and try again.',
    action: 'Try again',
  },
  card: {
    verified: 'Verified NGO',
    roles: (count) => (count === 0 ? 'No open roles right now' : `${count} open ${count === 1 ? 'role' : 'roles'}`),
  },
}

export const ngoProfile = {
  back: 'All NGOs',
  verified: 'Verified NGO',
  since: (year) => `Since ${year}`,
  sections: {
    about: 'About',
    impact: 'Impact',
    causes: 'Causes',
    worksIn: 'Works in',
    sdgs: 'UN goals',
    // Under the goals, for anyone who has not met the SDGs.
    sdgsNote: 'The UN’s 17 Sustainable Development Goals (SDGs) are a shared plan to end poverty, protect the planet and build fairer societies by 2030.',
    online: 'Find them online',
  },
  checks: {
    heading: 'Checked by HireNGO',
    body: 'Our team checked this NGO’s registration and documents before listing it.',
    // What each badge means for someone thinking of working with or giving to the NGO.
    badges: {
      '12a': 'Its income is exempt from tax.',
      '80g': 'Donations to it can be claimed against income tax.',
      csr1: 'It may take on CSR projects for companies.',
      fcra: 'It may receive donations from abroad.',
    },
  },
  roles: {
    eyebrow: 'Open roles',
    heading: (name) => ({ lead: 'Work with', emphasis: name }),
    all: 'Browse all roles',
    none: {
      heading: { lead: 'No roles open', emphasis: 'right now' },
      body: 'This NGO has nothing open at the moment. Other NGOs are hiring and looking for volunteers.',
      action: 'Browse all roles',
    },
  },
  notFound: {
    meta: {
      title: 'NGO not found',
      description: 'This NGO is not listed on HireNGO. Browse the verified NGOs instead.',
    },
    heading: { lead: 'This NGO is not', emphasis: 'listed' },
    body: 'It may not be verified yet, or its address has changed. Every verified NGO is in the directory.',
    action: 'Browse NGOs',
  },
  error: {
    heading: { lead: 'The loom', emphasis: 'stalled' },
    body: 'We could not load this NGO just now. Check your connection and try again.',
    action: 'Try again',
  },
}
