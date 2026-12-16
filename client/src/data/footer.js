import { site } from './site.js'

// Copy for the footer. Link groups live in footerLinks.js and social links in socials.js.
export const footer = {
  // The word in site.statement set in italic marigold.
  statementEmphasis: 'thread',
  newsletterHeading: 'Join the weave',
  socialsLabel: 'HireNGO on social media',
  rights: `${site.siteName}. All rights reserved.`,
  bottomLinks: [
    { label: 'Terms', to: '/terms' },
    { label: 'Privacy', to: '/privacy' },
  ],
  backToTop: 'Back to top',
  wordmark: site.siteName,
}
