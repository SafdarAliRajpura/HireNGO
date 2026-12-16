// Tab titles, meta descriptions and copy for each page. A page without a title
// uses "HireNGO | <tagline>" (see usePageMeta.js).
export const pages = {
  home: {
    meta: {},
    heading: { lead: 'Where purpose meets', emphasis: 'work' },
  },
  about: {
    meta: {
      title: 'About Us',
      description:
        'Meet the people behind HireNGO, the values we work by and the story of how we started.',
    },
    heading: { lead: 'About', emphasis: 'Us' },
  },
  terms: {
    meta: {
      title: 'Terms of Service',
      description:
        'The terms that apply when you use HireNGO to find work, volunteer or post roles as an NGO.',
    },
    heading: { lead: 'Terms of', emphasis: 'Service' },
  },
  privacy: {
    meta: {
      title: 'Privacy Policy',
      description: 'How HireNGO collects, uses and protects your personal information.',
    },
    heading: { lead: 'Privacy', emphasis: 'Policy' },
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
