import { site } from './site.js'

// Copy for the FAQ page (/faq). The questions themselves come from GET /api/v1/faqs, and staff
// write them at /admin/faq. Headings are { lead, emphasis }; the emphasis is in italics.

// These match server/src/constants/faqs.js.
export const FAQ_LIMITS = {
  questionMin: 10,
  questionMax: 160,
  answerMin: 20,
  answerMax: 2000,
  perAudience: 50,
}

// Who each group of questions is for, in the order the page shows them.
export const faqAudiences = [
  { id: 'everyone', label: 'General', hint: 'About HireNGO itself' },
  { id: 'talent', label: 'Job seekers', hint: 'Finding a role and applying' },
  { id: 'ngo', label: 'NGOs', hint: 'Verification and posting roles' },
]

export const faqPage = {
  meta: {
    title: 'FAQ',
    description:
      'Answers to what people ask HireNGO most: finding and applying for roles, how NGOs are verified, and posting roles as an NGO.',
  },
  eyebrow: 'Help centre',
  heading: { lead: 'Questions,', emphasis: 'answered' },
  subtext:
    'What people ask us most about finding a role, posting one as an NGO, and how HireNGO keeps everyone safe.',
  search: {
    label: 'Search the questions',
    placeholder: 'For example: verification, fee, internship',
    submit: 'Search',
    clear: 'Clear search',
  },
  tabsLabel: 'Questions for',
  results: {
    label: 'Questions',
    count: (total) => `${total} ${total === 1 ? 'question' : 'questions'}`,
    found: (total, query) => `${total} ${total === 1 ? 'question matches' : 'questions match'} “${query}”`,
    loading: 'Loading the questions',
    openAll: 'Open all',
    closeAll: 'Close all',
  },
  item: {
    copyLink: 'Copy link',
    copyLinkLabel: (question) => `Copy a link to “${question}”`,
    copied: 'Link copied',
    copyFailed: 'Could not copy. Copy the address from your browser instead.',
  },
  empty: {
    heading: { lead: 'No questions', emphasis: 'match' },
    body: 'Try fewer or different words, or ask us directly below.',
    action: 'Clear search',
  },
  none: {
    heading: { lead: 'Nothing here', emphasis: 'yet' },
    body: 'There are no questions in this group yet. Try another group, or ask us directly below.',
  },
  error: {
    heading: { lead: 'We could not load', emphasis: 'the questions' },
    body: 'Check your connection and try again.',
    action: 'Try again',
  },
  stuck: {
    heading: { lead: 'Still', emphasis: 'stuck?' },
    body: 'Write to us with your question, and someone from the HireNGO team will get back to you.',
    action: 'Contact us',
    to: `mailto:${site.email}`,
  },
}
