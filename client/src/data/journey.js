// The four "How it works" steps.
export const journey = [
  {
    id: 'search',
    eyebrow: '01',
    title: 'Search',
    body: 'Browse jobs and volunteer roles by cause, city and the time you can give.',
    icon: 'Search',
  },
  {
    id: 'match',
    eyebrow: '02',
    title: 'Match',
    body: 'We match your skills and availability with what NGOs actually need.',
    icon: 'Puzzle',
  },
  {
    id: 'join',
    eyebrow: '03',
    title: 'Join',
    body: 'Apply for a job or sign up to volunteer in a few taps.',
    icon: 'UserPlus',
  },
  {
    id: 'impact',
    eyebrow: '04',
    title: 'Impact',
    body: 'Log your hours and see the difference your work makes over time.',
    icon: 'TrendingUp',
  },
]

// Copy around the steps in the home page's "How it works" section.
export const journeySection = {
  eyebrow: 'How it works',
  heading: { lead: 'One thread,', emphasis: 'four steps' },
  stepLabel: 'Step', // shown as "Step 01"
  railLabel: 'How it works steps',
  goToStep: 'Go to step', // read as "Go to step 2: Match"
}
