import { site } from './site.js'

// Tab titles, meta descriptions and copy for each page. A page without a title
// uses "HireNGO | <tagline>" (see usePageMeta.js).
export const pages = {
  home: {
    meta: {},
  },
  about: {
    meta: {
      title: 'About Us',
      description:
        'Meet the people behind HireNGO, the values we work by and the story of how we started.',
    },
    eyebrow: 'About HireNGO',
    heading: { lead: 'We weave', emphasis: 'purpose', trail: 'into work' },
    purpose: {
      label: 'Our mission and vision',
      mission: 'Our mission',
      vision: 'Our vision',
    },
    values: {
      eyebrow: 'Our values',
      heading: { lead: 'What holds us', emphasis: 'together' },
      subtext: 'Six threads run through everything we build.',
      hint: 'Hover, focus or tap a swatch to turn it over.', // only shown when swatches can flip
    },
    story: {
      eyebrow: 'Our story',
      heading: { lead: 'Woven one', emphasis: 'year', trail: 'at a time' },
    },
    advisors: {
      eyebrow: 'Guidance',
      heading: { lead: 'Our advisory', emphasis: 'board' },
      subtext: 'People from public health, technology, finance and the field who keep our work honest.',
      linkedIn: 'on LinkedIn', // read as "<name> on LinkedIn"
    },
    cta: {
      heading: { lead: 'Ready to add', emphasis: 'your thread', trail: '?' },
      body: 'Find a role that fits your time and skills, or bring your NGO into the weave.',
      primary: { label: 'Find opportunities', to: '/#search' },
      secondary: { label: 'Partner with us', href: `mailto:${site.email}` },
    },
  },
  terms: {
    meta: {
      title: 'Terms of Service',
      description:
        'The terms that apply when you use HireNGO to find work, volunteer or post roles as an NGO.',
    },
  },
  privacy: {
    meta: {
      title: 'Privacy Policy',
      description: 'How HireNGO collects, uses and protects your personal information.',
    },
  },
  // Shared by the Terms of Service and Privacy Policy pages (their text is in data/legal/).
  legal: {
    notice: 'This is placeholder text for development and is not legal advice.',
    eyebrow: 'Legal',
    lastUpdated: 'Last updated:',
    contents: 'On this page',
    backToTop: 'Back to top',
  },
  notFound: {
    meta: {
      title: 'Page not found',
      description: 'The page you were looking for could not be found on HireNGO.',
    },
    code: { lead: '4', emphasis: '0', trail: '4' },
    heading: { lead: 'This thread', emphasis: 'came loose' },
    body: 'The page you followed has slipped off the loom, but every thread can be picked up again.',
    cta: 'Back to home',
  },
}
