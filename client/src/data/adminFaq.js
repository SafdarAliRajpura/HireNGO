import { FAQ_LIMITS } from './faq.js'

// Copy for the staff screen that writes the FAQ page's questions, at /admin/faq. Headings are
// { lead, emphasis }; the emphasis is in italics.

const { questionMin, questionMax, answerMin, answerMax } = FAQ_LIMITS

export const adminFaq = {
  eyebrow: 'Platform admin',
  heading: { lead: 'The', emphasis: 'FAQ' },
  intro:
    'The questions on the public FAQ page, by who they are for. Add new ones as people ask them, keep the answers current, and hide any that no longer apply.',
  viewPage: 'Open the FAQ page',
  newTab: '(opens in a new tab)',
  tabsLabel: 'Question groups',
  loading: 'Loading the questions',
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'the questions' },
    body: 'Check your connection and try again. If it keeps happening, the server may be restarting.',
    action: 'Try again',
  },
  empty: {
    heading: { lead: 'No questions', emphasis: 'yet' },
    body: 'Add the first question for this group.',
  },
  add: 'Add a question',
  full: (max) => `This group holds the most questions it can (${max}, counting hidden ones).`,
  row: {
    hidden: 'Hidden',
    hiddenNote: 'Not on the FAQ page',
    position: (n) => `${n}.`,
    moveUp: (question) => `Move “${question}” up`,
    moveDown: (question) => `Move “${question}” down`,
    edit: 'Edit',
    editLabel: (question) => `Edit “${question}”`,
    hide: 'Hide',
    hideLabel: (question) => `Hide “${question}” from the FAQ page`,
    show: 'Show',
    showLabel: (question) => `Show “${question}” on the FAQ page`,
    working: 'Saving…',
  },
  form: {
    addHeading: 'New question',
    editHeading: 'Edit the question',
    audience: { label: 'Who it is for' },
    question: {
      label: 'Question',
      hint: 'Write it the way people ask it, ending with a question mark.',
    },
    answer: {
      label: 'Answer',
      hint: 'Plain text. Leave a blank line between paragraphs.',
    },
    slugNote: (slug) => `Its link stays /faq#${slug}, even if you change the words.`,
    add: 'Add the question',
    adding: 'Adding…',
    save: 'Save changes',
    saving: 'Saving…',
    cancel: 'Cancel',
    errors: {
      audience: 'Choose who the question is for.',
      questionMissing: 'Write the question.',
      questionShort: `Write the question in at least ${questionMin} characters.`,
      questionLong: `Keep the question to ${questionMax} characters or fewer.`,
      answerMissing: 'Write the answer.',
      answerShort: `Write the answer in at least ${answerMin} characters.`,
      answerLong: `Keep the answer to ${answerMax.toLocaleString('en-IN')} characters or fewer.`,
    },
  },
  status: {
    added: (question) => `Added “${question}”.`,
    saved: (question) => `Saved “${question}”.`,
    hidden: (question) => `“${question}” is hidden from the FAQ page.`,
    shown: (question) => `“${question}” is on the FAQ page again.`,
    moved: (question, position) => `Moved “${question}” to number ${position}.`,
  },
}
