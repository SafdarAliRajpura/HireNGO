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
      primary: { label: 'Find opportunities', to: '/jobs' },
      // Opens Contact us with Partnerships already picked.
      secondary: { label: 'Partner with us', to: '/contact?topic=partnership' },
    },
  },
  jobs: {
    meta: {
      title: 'Jobs and volunteering',
      description:
        'Browse paid roles and volunteer openings from verified NGOs across India. Filter by cause, city, type and where you want to work.',
    },
    eyebrow: 'Jobs and volunteering',
    heading: { lead: 'Find your', emphasis: 'thread' },
    subtext:
      'Paid roles and volunteer openings from verified NGOs across India. Pick a cause, choose how you want to work and apply straight to the NGO.',
    search: {
      label: 'Search jobs, roles or NGOs',
      placeholder: 'Role, skill, city or NGO',
      submit: 'Search',
      clear: 'Clear search',
    },
    filters: {
      label: 'Filters',
      // The phones' button that opens the filters, with how many are on.
      toggle: 'Filters',
      active: (count) => `${count} on`,
      causes: 'Cause',
      allCauses: 'All causes',
      sdg: 'UN goal (SDG)',
      state: 'State',
      anyState: 'Any state',
      city: 'City',
      anyCity: 'Any city',
      type: 'Type',
      allTypes: 'All',
      commitment: 'Commitment',
      anyCommitment: 'Any',
      mode: 'Work mode',
      anyMode: 'Any',
      sort: 'Sort by',
      clear: 'Clear filters',
      // Closes the filters on phones and goes to the results.
      show: (count) => (count ? `Show ${count}` : 'Show results'),
    },
    results: {
      label: 'Results',
      count: (total) => `${total.toLocaleString('en-IN')} ${total === 1 ? 'opportunity' : 'opportunities'}`,
      range: (from, to, total) => `Showing ${from}–${to} of ${total}`,
      loading: 'Loading opportunities',
    },
    empty: {
      heading: { lead: 'No threads', emphasis: 'match' },
      body: 'Try fewer words, another cause or city, or a different work mode.',
      action: 'Clear filters',
    },
    error: {
      heading: { lead: 'The loom', emphasis: 'stalled' },
      body: 'We could not load opportunities just now. Check your connection and try again.',
      action: 'Try again',
    },
    pagination: {
      label: 'Result pages',
      previous: 'Previous page',
      next: 'Next page',
      page: (number) => `Page ${number}`,
    },
  },
  // Shared by the listing cards and the job detail page.
  jobCard: {
    remote: 'Remote',
    verified: 'Verified NGO',
    volunteer: 'Volunteer role',
    hours: (hours) => `${hours} hrs a week`,
    posted: (when) => `Posted ${when}`,
    closesToday: 'Closes today',
    closesIn: (days) => `Closes in ${days} ${days === 1 ? 'day' : 'days'}`,
    closesOn: (date) => `Apply by ${date}`,
    closed: 'Applications closed',
  },
  jobDetail: {
    back: 'All opportunities',
    at: 'at',
    sections: {
      about: 'About the role',
      responsibilities: 'What you will do',
      requirements: 'What you will bring',
      skills: 'Skills',
      benefits: 'What you will gain',
      sdgs: 'UN goals it works towards',
    },
    apply: {
      heading: 'Apply for this role',
      pay: 'Pay',
      volunteer: 'Unpaid volunteer role',
      deadline: 'Apply by',
      posted: 'Posted',
      openings: 'Openings',
      action: 'Apply now',
      subject: (title) => `Application: ${title}`,
      note: 'Applications go straight to the NGO by email.',
      closed: 'Applications have closed for this role.',
      // Shown when "Apply now" is pressed: where to send the application and a way to write it.
      how: {
        heading: 'How to apply',
        intro: (ngo) => `${ngo} takes applications by email. Write from any email account.`,
        to: 'Send to',
        copy: 'Copy',
        copyLabel: 'Copy the email address',
        copied: 'Email address copied.',
        copyFailed: 'Could not copy it. Select the address and copy it instead.',
        subject: 'Subject',
        include: 'Include',
        withCv: 'Your CV as a PDF, and a few lines on why this role',
        withoutCv: 'A few lines on why this role, and when you are free',
        writeIn: 'Write it in',
        gmail: 'Gmail',
        outlook: 'Outlook',
        app: 'Email app',
        newTab: '(opens in a new tab)',
        body: ({ ngo, title, url, cv }) =>
          `Dear ${ngo} team,\n\nI would like to apply for ${title}, which I found on HireNGO: ${url}\n\n${cv ? 'My CV is attached.\n\n' : ''}`,
      },
    },
    share: {
      heading: 'Share this role',
      // The phone's own share sheet, where the browser has one.
      native: 'Share',
      copy: 'Copy link',
      copied: 'Link copied',
      copyFailed: 'Could not copy the link. Copy it from the address bar instead.',
      newTab: '(opens in a new tab)',
      whatsapp: 'Share on WhatsApp',
      linkedin: 'Share on LinkedIn',
      x: 'Share on X',
      email: 'Share by email',
      text: (title, ngo) => `${title} at ${ngo}, on HireNGO`,
      emailSubject: (title) => `A role you might like: ${title}`,
      emailBody: (text, url) => `${text}\n\n${url}`,
    },
    ngo: {
      heading: 'About the NGO',
      based: 'Based in',
      founded: 'Founded',
      causes: 'Causes',
      profile: 'See their profile',
    },
    related: {
      eyebrow: 'Keep exploring',
      lead: 'More in',
      all: (cause) => `See all ${cause} roles`,
    },
    // Above a closed role, whose page stays up for 90 days after it closed.
    closedNotice: {
      heading: 'This role has closed',
      reasons: {
        filled: (ngo) => `${ngo} has filled it.`,
        ngo: (ngo) => `${ngo} closed it.`,
        deadline: () => 'Its closing date passed.',
      },
      when: (date) => `Closed on ${date}.`,
      related: 'Similar open roles are below.',
      toRelated: 'See similar roles',
      browse: 'Browse open roles',
    },
    notFound: {
      meta: {
        title: 'Opportunity not found',
        description: 'This opportunity has closed or moved. Browse other open roles on HireNGO.',
      },
      heading: { lead: 'This opening has', emphasis: 'closed' },
      body: 'The role may have been filled or removed. Plenty of others are still open.',
      action: 'Browse opportunities',
    },
    error: {
      heading: { lead: 'The loom', emphasis: 'stalled' },
      body: 'We could not load this opportunity just now. Check your connection and try again.',
      action: 'Try again',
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
