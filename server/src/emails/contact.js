// The emails a Contact Us message sends (Week 2). Each returns { to, subject, text, html } for the
// mailer; the team's copy also has replyTo, so answering it writes to the sender.
import { CONTACT_TOPIC_NAMES } from '../constants/contact.js'
import { renderEmail } from './layout.js'

// The staff inbox, in the admin area.
const INBOX_PATH = '/admin/contact'
const PREVIEW_LENGTH = 90

/**
 * To the sender: their message arrived. Anyone can type any address into the form, so this says
 * nothing they wrote (not even their name), and cannot be used to send someone else words of the
 * writer's choosing. message: the saved message.
 */
export function contactReceived({ message, appUrl }) {
  return {
    to: message.email,
    ...renderEmail(
      {
        subject: 'We got your message',
        preheader: `Reference ${message.reference}. We usually reply within two working days.`,
        eyebrow: 'Contact us',
        heading: { text: 'Message', emphasis: 'received' },
        greeting: 'Hello,',
        paragraphs: [
          'Thank you for writing to HireNGO. Your message reached our team, and someone will reply to this address, usually within two working days.',
          `You wrote to us about: ${CONTACT_TOPIC_NAMES[message.topic].toLowerCase()}.`,
          'While you wait, the FAQ may already have your answer.',
        ],
        action: { label: 'Read the FAQ', url: `${appUrl}/faq` },
        note: `Your reference is ${message.reference}. Quote it if you write to us again about this.`,
        safety: 'HireNGO never asks for money, card details or passwords. If anyone does, in our name or an NGO’s, please tell us.',
        reason: 'You got this email because this address was given in the contact form on HireNGO. If that was not you, you can ignore it.',
      },
      { siteUrl: appUrl },
    ),
  }
}

/** To the team inbox (to): the whole message, with a reply going straight to the sender. */
export function contactCopy({ message, to, appUrl }) {
  const topic = CONTACT_TOPIC_NAMES[message.topic]
  const paragraphs = message.message.split(/\n\s*\n/).filter(Boolean)
  const preview = message.message.replace(/\s+/g, ' ')
  return {
    to,
    replyTo: message.email,
    ...renderEmail(
      {
        subject: `New message from ${message.name}: ${topic} (${message.reference})`,
        preheader: preview.length > PREVIEW_LENGTH ? `${preview.slice(0, PREVIEW_LENGTH - 1)}…` : preview,
        eyebrow: `Contact form · ${message.reference}`,
        heading: { text: 'A new', emphasis: 'message' },
        greeting: `${message.name} (${message.email}) wrote about ${topic.toLowerCase()}:`,
        paragraphs,
        action: { label: 'Open the inbox', url: `${appUrl}${INBOX_PATH}` },
        note: `Reply to this email to answer ${message.name} directly, then mark the message handled in the inbox.`,
        reason: 'You got this email because this address receives copies of the messages sent through the HireNGO contact form.',
      },
      { siteUrl: appUrl },
    ),
  }
}
