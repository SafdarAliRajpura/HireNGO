// The emails an NGO's owner, admins and the role's author get when a moderator decides on a role
// the scam checks held back (docs/MVP_SPEC.md, C4). Each returns { to, subject, text, html }.
import { ROLE_DECISION_REASONS } from '../constants/roleReview.js'
import { renderEmail } from './layout.js'

const RULES_NOTE =
  'Roles on HireNGO never ask applicants for money, and people get in touch by applying, not by phone or chat apps.'

function greeting(user) {
  return user.name ? `Hi ${user.name},` : 'Hi there,'
}

function why(org) {
  return `You got this email because you are on the team of ${org.name} on HireNGO.`
}

/** The reason, then the moderator's note, one paragraph for each line. */
function reasonParagraphs(review) {
  const lines = (review?.reason ?? '').split('\n').map((line) => line.trim()).filter(Boolean)
  return [`Reason: ${ROLE_DECISION_REASONS[review?.reasonCode] ?? ROLE_DECISION_REASONS.other}`, ...lines.map((line) => `“${line}”`)]
}

export function roleApproved({ user, org, role, appUrl }) {
  const live = role.status === 'open'
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: live ? `${role.title} is live on HireNGO` : `${role.title} passed review`,
        preheader: live ? 'Our team checked your role, and people can find it now.' : 'Our team checked your changes.',
        eyebrow: 'Roles',
        heading: live ? { text: 'Your role is', emphasis: 'live' } : { text: 'Your changes', emphasis: 'passed' },
        greeting: greeting(user),
        paragraphs: live
          ? [`Our team checked ${role.title}, and it is now live on HireNGO, where people can find it and apply.`]
          : [`Our team checked the changes to ${role.title}. The role is still paused: resume it from your roles page when you are ready.`],
        action: live
          ? { label: 'See the role', url: `${appUrl}/jobs/${role.slug}` }
          : { label: 'Open your roles', url: `${appUrl}/org/opportunities` },
        note: 'A role is checked by a person when it mentions fees, payment or contact details, or offers unusual pay. Thank you for keeping HireNGO safe.',
        reason: why(org),
      },
      { siteUrl: appUrl },
    ),
  }
}

export function roleSentBack({ user, org, role, appUrl }) {
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: `${role.title} needs a change before it goes live`,
        preheader: ROLE_DECISION_REASONS[role.review?.reasonCode] ?? ROLE_DECISION_REASONS.other,
        eyebrow: 'Roles',
        heading: { text: 'One more', emphasis: 'stitch to fix' },
        greeting: greeting(user),
        paragraphs: [
          `Our team checked ${role.title} and sent it back to your drafts, so it is not public.`,
          ...reasonParagraphs(role.review),
          'Edit the role to fix what the note mentions, then publish it again.',
        ],
        action: { label: 'Edit the role', url: `${appUrl}/org/opportunities/${role._id}/edit` },
        note: RULES_NOTE,
        reason: why(org),
      },
      { siteUrl: appUrl },
    ),
  }
}

export function roleRemoved({ user, org, role, appUrl }) {
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: `${role.title} was removed from HireNGO`,
        preheader: ROLE_DECISION_REASONS[role.review?.reasonCode] ?? ROLE_DECISION_REASONS.other,
        eyebrow: 'Roles',
        heading: { text: 'A role was', emphasis: 'removed' },
        greeting: greeting(user),
        paragraphs: [
          `Our team removed ${role.title} from HireNGO. It is closed, and its page no longer shows to anyone.`,
          ...reasonParagraphs(role.review),
        ],
        action: { label: 'Open your roles', url: `${appUrl}/org/opportunities?status=closed` },
        note: RULES_NOTE,
        reason: why(org),
      },
      { siteUrl: appUrl },
    ),
  }
}
