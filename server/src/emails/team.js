// The email someone gets when an NGO invites them to its team (docs/MVP_SPEC.md, B5 and 9).
// It returns { to, subject, text, html } for the mailer.
import { MEMBER_ROLE_NAMES } from '../constants/team.js'
import { renderEmail } from './layout.js'

// What each invited role can do, as the email explains it.
const ROLE_DUTIES = {
  admin: 'As an Admin you can change the profile, verification and team, and do all the recruiting.',
  recruiter: 'As a Recruiter you can post roles and work with the people who apply.',
}

const DATE = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })

/**
 * invite: { email, role, expiresAt }; org: { name }; inviter: { name, email }; url: the invite
 * page with its token.
 */
export function teamInvite({ invite, org, inviter, url, appUrl }) {
  const who = inviter?.name || 'A colleague'
  const role = MEMBER_ROLE_NAMES[invite.role]
  return {
    to: invite.email,
    ...renderEmail(
      {
        subject: `${who} invited you to join ${org.name} on HireNGO`,
        preheader: `Join the team as ${role === 'Admin' ? 'an' : 'a'} ${role}.`,
        eyebrow: 'Team invite',
        heading: { text: 'Join the', emphasis: 'team' },
        greeting: 'Hello,',
        paragraphs: [
          `${who} invited you to join ${org.name} on HireNGO, where NGOs find people for jobs and volunteering.`,
          ROLE_DUTIES[invite.role],
          `Log in or create an NGO account with this email address (${invite.email}), then accept the invite.`,
        ],
        action: { label: 'See the invite', url },
        note: `The invite works until ${DATE.format(invite.expiresAt)}.`,
        safety: 'If you were not expecting this, you can ignore it and nothing will happen.',
        reason: `You got this email because a member of ${org.name} invited this address to its team on HireNGO.`,
      },
      { siteUrl: appUrl },
    ),
  }
}
