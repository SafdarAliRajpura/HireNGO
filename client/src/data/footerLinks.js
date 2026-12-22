import { site } from './site.js'

// Footer link groups. A "to" starting with "mailto:" is an email link, not a route.
export const footerLinks = [
  {
    title: 'Platform',
    links: [
      { label: 'Home', to: '/' },
      { label: 'Jobs and volunteering', to: '/jobs' },
      { label: 'NGO directory', to: '/ngos' },
      { label: 'How it works', to: '/#how-it-works' },
      { label: 'For NGOs', to: '/#partners' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', to: '/about' },
      { label: 'Contact', to: `mailto:${site.email}` },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms of Service', to: '/terms' },
      { label: 'Privacy Policy', to: '/privacy' },
    ],
  },
]
