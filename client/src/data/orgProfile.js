// Copy for the NGO profile editor at /org/profile (docs/MVP_SPEC.md, B2 and 7.3): the public
// profile, edited one section at a time, beside a preview of how job seekers will see it. The
// fields onboarding also asks for (name, legal form, place, contact) reuse its labels from
// ngoOnboarding.js. Headings are { lead, emphasis }; the emphasis is in italics.

export const orgProfile = {
  eyebrow: 'Your organization',
  heading: { lead: 'Your', emphasis: 'public profile' },
  intro: 'This is how job seekers and volunteers will get to know your NGO. Edit one part at a time; each part saves on its own.',
  loading: 'Loading your profile',
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'your profile' },
    body: 'Check your connection, then try again.',
    action: 'Try again',
  },
  // Before NGO onboarding has made the organization.
  none: {
    heading: { lead: 'Set up your', emphasis: 'organization' },
    body: 'Your profile starts with three short steps: your NGO, its verification and a look at your first role.',
    action: 'Set up your organization',
  },
  // Where the profile stands, by verification status.
  visibility: {
    unsubmitted: {
      text: 'Your profile goes public once your organization is verified.',
      action: 'Get verified',
    },
    pending: { text: 'Your profile goes public once our team has checked your verification details.' },
    verified: {
      text: 'Your organization is verified, so this profile is public in the NGO directory.',
      action: 'See your public profile',
    },
    rejected: {
      text: 'Your profile goes public once your organization is verified. Our team asked for changes.',
      action: 'Fix and submit again',
    },
  },
  readOnly: 'Only owners and admins can change the profile. Ask one of them if something needs updating.',
  jumpToPreview: 'See the preview',
  actions: {
    edit: 'Edit',
    cancel: 'Cancel',
    save: 'Save',
    saving: 'Saving…',
  },
  // Read out once a section is saved.
  saved: (section) => `${section} saved.`,
  notAdded: 'Not added yet',
  // Labels in the saved view of a section.
  summary: {
    basedIn: 'Based in',
    causes: 'Causes',
    sdgs: 'UN goals',
    worksIn: 'Works in',
    socialPages: 'Social pages',
  },
  // Shown when the server refused something that is about no field in the section.
  refused: 'Some details could not be saved. Check them and try again.',

  sections: {
    basics: { title: 'Basics' },
    logo: {
      title: 'Logo',
      none: 'No logo yet. Your initials show in its place.',
      // LogoField's copy: the change is sent when the section is saved.
      field: {
        label: 'Logo',
        hint: 'A PNG, JPG or WebP, up to 1 MB. A square image looks best.',
        choose: 'Choose a logo',
        change: 'Choose another',
        remove: 'Remove',
        none: 'No logo yet',
        alt: (name) => `${name || 'Your organization'}’s logo`,
        picked: (name) => `${name} will be uploaded when you save.`,
        removing: 'The logo will be removed when you save.',
      },
    },
    story: {
      title: 'Mission and story',
      mission: {
        label: 'Mission',
        hint: 'One line on the change you work for, such as “Every child in rural Maharashtra reads by age eight.”',
      },
      description: { label: 'About your organization', hint: 'What you do, for whom and where.' },
    },
    reach: {
      title: 'Causes, goals and reach',
      sdgs: {
        legend: 'UN goals your work serves',
        hint: 'Pick 1 to 5 of the UN’s Sustainable Development Goals (SDGs). We started you with the ones that match your causes. People can find you by them in the NGO directory.',
      },
      statesServed: {
        label: 'States you work in',
        hint: 'Add each state or union territory where you run programmes. Leave this empty if you work only where you are based.',
        add: 'Add a state or union territory',
        addButton: 'Add',
        remove: (state) => `Remove ${state}`,
        // Read out after a change.
        added: (state) => `${state} added.`,
        removed: (state) => `${state} removed.`,
        none: 'Only where you are based',
      },
    },
    impact: {
      title: 'Impact',
      legend: 'Impact figures',
      hint: 'Up to four figures that show what your work has done, such as 1,200 children taught.',
      figure: (n) => `Figure ${n}`,
      value: { label: 'Figure' },
      label: { label: 'What it counts' },
      add: 'Add a figure',
      remove: (n) => `Remove figure ${n}`,
      full: 'You have added four figures, the most a profile shows.',
      empty: 'No figures yet.',
    },
    links: {
      title: 'Website and social pages',
      social: {
        facebook: { label: 'Facebook page', hint: 'Such as facebook.com/yourngo.' },
        instagram: { label: 'Instagram', hint: 'Such as instagram.com/yourngo.' },
        linkedin: { label: 'LinkedIn page', hint: 'Such as linkedin.com/company/yourngo.' },
        x: { label: 'X (Twitter)', hint: 'Such as x.com/yourngo.' },
        youtube: { label: 'YouTube channel', hint: 'Such as youtube.com/@yourngo.' },
      },
    },
    contact: { title: 'Staff contact' },
  },

  errors: {
    missionTooLong: 'Keep the mission to 160 characters.',
    sdgsMissing: 'Pick at least one UN goal.',
    impactValueMissing: 'Enter the figure, such as 1,200 or 40+.',
    impactValueTooLong: 'Keep the figure to 12 characters, such as 1,200 or 40+.',
    impactLabelMissing: 'Say what the figure counts, such as children taught.',
    impactLabelTooLong: 'Keep this to 40 characters.',
    social: {
      facebook: 'Enter your Facebook page’s address, such as https://facebook.com/yourngo.',
      instagram: 'Enter your Instagram page’s address, such as https://instagram.com/yourngo.',
      linkedin: 'Enter your LinkedIn page’s address, such as https://linkedin.com/company/yourngo.',
      x: 'Enter your X page’s address, such as https://x.com/yourngo.',
      youtube: 'Enter your YouTube page’s address, such as https://youtube.com/@yourngo.',
    },
  },

  preview: {
    label: 'Preview',
    title: 'How job seekers will see it',
    note: 'Updates as you type. Staff contact details never show here.',
    verified: 'Verified NGO',
    since: (year) => `Since ${year}`,
    impact: 'Impact',
    causes: 'Causes',
    worksIn: 'Works in',
    about: 'About',
    online: 'Find them online',
    website: 'Website',
    newTab: '(opens in a new tab)',
    social: { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', x: 'X', youtube: 'YouTube' },
  },
}
