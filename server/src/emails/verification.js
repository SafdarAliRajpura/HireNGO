// The emails an NGO's owner and admins get when a moderator decides on its verification
// (docs/MVP_SPEC.md, 9). Each returns { to, subject, text, html } for the mailer.
import { DECISION_REASONS } from '../constants/verification.js'
import { renderEmail } from './layout.js'

// The badge names as NGOs know their certificates.
const BADGE_NAMES = { '12a': '12A', '80g': '80G', csr1: 'CSR-1', fcra: 'FCRA' }

function greeting(user) {
  return user.name ? `Hi ${user.name},` : 'Hi there,'
}

function why(org) {
  return `You got this email because you are an owner or admin of ${org.name} on HireNGO.`
}

/** "12A, 80G and FCRA" */
function listOf(items) {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

/** The moderator's note, one paragraph for each line, after the reason. */
function reasonParagraphs(reasonCode, note) {
  const lines = (note ?? '').split('\n').map((line) => line.trim()).filter(Boolean)
  return [`Reason: ${DECISION_REASONS[reasonCode] ?? DECISION_REASONS.other}`, ...lines.map((line) => `“${line}”`)]
}

export function verificationApproved({ user, org, appUrl }) {
  const badges = (org.badges ?? []).map((badge) => BADGE_NAMES[badge] ?? badge)
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: `${org.name} is verified on HireNGO`,
        preheader: 'Your verification badge is on your profile.',
        eyebrow: 'Verification',
        heading: { text: 'You are', emphasis: 'verified' },
        greeting: greeting(user),
        paragraphs: [
          `Good news: we checked the details and documents ${org.name} sent, and your organization is now verified on HireNGO.`,
          badges.length > 0
            ? `Your profile also shows the ${listOf(badges)} ${badges.length === 1 ? 'badge' : 'badges'}, so people can see the certificates you hold.`
            : 'People will see the verified mark on your profile and roles.',
        ],
        action: { label: 'Open your organization', url: `${appUrl}/org/verification` },
        note: 'If your Darpan ID or registration number changes, update it on HireNGO and we will check it again.',
        reason: why(org),
      },
      { siteUrl: appUrl },
    ),
  }
}

export function verificationRejected({ user, org, appUrl }) {
  const { reasonCode, reason } = org.verification
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: `We could not verify ${org.name} yet`,
        preheader: DECISION_REASONS[reasonCode] ?? DECISION_REASONS.other,
        eyebrow: 'Verification',
        heading: { text: 'One more', emphasis: 'stitch to fix' },
        greeting: greeting(user),
        paragraphs: [
          `We reviewed the details ${org.name} sent for verification and could not approve them yet.`,
          ...reasonParagraphs(reasonCode, reason),
          'Fix what the note mentions and send your details again. You can do it on HireNGO now.',
        ],
        action: { label: 'Fix and send again', url: `${appUrl}/org/verification` },
        note: 'We aim to decide within two working days of each submission.',
        reason: why(org),
      },
      { siteUrl: appUrl },
    ),
  }
}

export function verificationRevoked({ user, org, appUrl }) {
  const { reasonCode, reason } = org.verification
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: `${org.name} is no longer verified on HireNGO`,
        preheader: DECISION_REASONS[reasonCode] ?? DECISION_REASONS.other,
        eyebrow: 'Verification',
        heading: { text: 'Your verification is', emphasis: 'on hold' },
        greeting: greeting(user),
        paragraphs: [
          `We took another look at ${org.name} and have withdrawn its verification for now, so its badges no longer show.`,
          ...reasonParagraphs(reasonCode, reason),
          'Fix what the note mentions and send your details again, and we will review them once more.',
        ],
        action: { label: 'Open verification', url: `${appUrl}/org/verification` },
        note: 'We aim to decide within two working days of each submission.',
        reason: why(org),
      },
      { siteUrl: appUrl },
    ),
  }
}
