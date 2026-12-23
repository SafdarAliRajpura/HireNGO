// The email a role's creator gets when the hourly job closes it at its deadline (docs/MVP_SPEC.md,
// N-15). It returns { to, subject, text, html } for the mailer.
import { CLOSED_PAGE_DAYS } from '../constants/jobOptions.js'
import { renderEmail } from './layout.js'

const DATE = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })

/** user: { name, email }; org: { name }; role: { title, slug, deadline }. */
export function roleExpired({ user, org, role, appUrl }) {
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: `${role.title} has closed`,
        preheader: 'Its closing date passed, so it left the listing.',
        eyebrow: 'Roles',
        heading: { text: 'Your role has', emphasis: 'closed' },
        greeting: user.name ? `Hi ${user.name},` : 'Hi there,',
        paragraphs: [
          `${role.title} reached its closing date on ${DATE.format(role.deadline)}, so HireNGO closed it and took it out of search.`,
          `Its page stays up for ${CLOSED_PAGE_DAYS} days, marked closed, so links to it still work and lead people to similar roles.`,
          'Still need people? Duplicate it from your roles page and give the copy a new closing date.',
        ],
        action: { label: 'Open your roles', url: `${appUrl}/org/opportunities?status=closed` },
        reason: `You got this email because you posted this role for ${org.name} on HireNGO.`,
      },
      { siteUrl: appUrl },
    ),
  }
}
