import { site } from './site.js'

// Copy for the Contact Us page (/contact). Messages go to POST /api/v1/contact, and staff read
// them at /admin/contact. Headings are { lead, emphasis }; the emphasis is in italics.

// These match server/src/constants/contact.js.
export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  messageMin: 20,
  messageMax: 3000,
}

// What a message can be about, in the form's order. The ids match the server's.
export const contactTopics = [
  { id: 'general', label: 'A general question' },
  { id: 'roles', label: 'Finding or applying for a role' },
  { id: 'ngo', label: 'Posting roles or NGO verification' },
  { id: 'account', label: 'My account or signing in' },
  { id: 'safety', label: 'A scam or safety concern' },
  { id: 'partnership', label: 'Partnerships and media' },
  { id: 'feedback', label: 'Feedback about HireNGO' },
]

export const contactPage = {
  meta: {
    title: 'Contact us',
    description:
      'Write to the HireNGO team about finding a role, posting one as an NGO, your account or anything that does not look right. A real person replies, usually within two working days.',
  },
  eyebrow: 'Contact us',
  heading: { lead: 'We’d love to', emphasis: 'hear from you' },
  subtext:
    'A question about a role, help with your NGO’s account, or something that does not look right: tell us, and a real person will reply.',
  form: {
    heading: 'Send us a message',
    intro: 'Every field is needed, so we can understand and reply.',
    name: { label: 'Your name', hint: 'What should we call you?' },
    email: { label: 'Email address', hint: 'We reply to this address.' },
    topic: { legend: 'What is it about?' },
    message: { label: 'Your message', hint: 'Include the role or NGO’s name if it is about one, and anything you have tried.' },
    // A field people never see; a bot that fills it in is ignored.
    honeypot: 'Leave this field empty',
    safety:
      'Tell us the role or NGO’s name and what they asked for. Never pay anyone to apply: genuine NGOs and HireNGO never charge you.',
    privacy: {
      before: 'We use these details only to reply to you, and delete messages after 12 months. See our',
      link: 'Privacy Policy',
      to: '/privacy',
      after: '.',
    },
    submit: 'Send message',
    sending: 'Sending…',
    errors: {
      nameMissing: 'Write your name.',
      nameShort: `Write your name in at least ${CONTACT_LIMITS.nameMin} characters.`,
      nameLong: `Keep your name to ${CONTACT_LIMITS.nameMax} characters or fewer.`,
      email: 'Enter an email address such as name@example.org, so we can reply.',
      topic: 'Choose what your message is about.',
      messageMissing: 'Write your message.',
      messageShort: `Tell us a little more: at least ${CONTACT_LIMITS.messageMin} characters.`,
      messageLong: `Keep the message to ${CONTACT_LIMITS.messageMax.toLocaleString('en-IN')} characters or fewer.`,
    },
  },
  sent: {
    eyebrow: 'Message sent',
    heading: (firstName) => ({ lead: 'Thank you,', emphasis: firstName ? `${firstName}` : 'we have it' }),
    body: (email) =>
      `We have emailed a confirmation to ${email}. Someone from the team will reply there, usually within two working days.`,
    spam: 'Nothing in your inbox? Look in spam or promotions, and add us to your contacts.',
    reference: 'Your reference',
    referenceHint: 'Quote it if you write to us again about this.',
    copy: 'Copy',
    copyLabel: (reference) => `Copy the reference ${reference}`,
    copied: 'Copied',
    copyFailed: 'Could not copy. Select the reference instead.',
    another: 'Send another message',
    faq: { label: 'Read the FAQ', to: '/faq' },
  },
  aside: {
    heading: 'Other ways to get help',
    items: [
      {
        id: 'faq',
        title: 'Browse the FAQ',
        body: 'Answers to what people ask us most, from applying for a role to NGO verification.',
        link: { label: 'Read the FAQ', to: '/faq' },
      },
      {
        id: 'email',
        title: 'Email us',
        body: 'Prefer your own inbox? Write to us directly.',
        link: { label: site.email, href: `mailto:${site.email}` },
      },
      {
        id: 'time',
        title: 'When we reply',
        body: 'Usually within two working days, Monday to Friday.',
      },
    ],
    safety: {
      heading: { lead: 'We never ask for', emphasis: 'money' },
      body: 'HireNGO and genuine NGOs never charge you to apply. If anyone asks for a fee, choose “A scam or safety concern” and tell us.',
    },
  },
}
