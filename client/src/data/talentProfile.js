// Copy for the talent profile editor at /app/profile (docs/MVP_SPEC.md, A3 and 7.2): the
// profile, edited one part at a time, beside a preview of what NGOs see when someone applies.
// The parts onboarding also asks about reuse its copy from onboarding.js. Headings are
// { lead, emphasis }; the emphasis is in italics.

export const talentProfile = {
  eyebrow: 'Your workroom',
  heading: { lead: 'Your', emphasis: 'profile' },
  intro: 'NGOs read this when you apply. Edit one part at a time; each part saves on its own.',
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'your profile' },
    body: 'Check your connection, then try again.',
    action: 'Try again',
  },
  privacy: 'Your profile is private. Only the NGOs you apply to see it, with your CV.',
  jumpToPreview: 'See what NGOs see',

  // The meter at the top, with a button that opens the next part to fill in.
  strength: {
    label: 'Your profile',
    complete: 'complete',
    next: 'Next to add',
    done: 'Everything is in. Keep it fresh as your work grows.',
  },

  // Read out once a part is saved.
  saved: (section) => `${section} saved.`,
  // On each row of a list; the button's full name says which row ("Remove role 2").
  remove: 'Remove',
  // Shown when the server refused something that is about no field in the part.
  refused: 'Some details could not be saved. Check them and try again.',

  // Months for the dates of a role, and the words around them.
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  // "Apr 2021 – Present"
  present: 'Present',
  month: 'Month',
  year: 'Year',

  sections: {
    basics: {
      title: 'Name and headline',
      name: { label: 'Your name', hint: 'As NGOs should address you. It also shows on your account.' },
      headline: { label: 'Headline', hint: 'One line on who you are, such as “Teacher and youth mentor”.' },
    },
    about: {
      title: 'About you',
      about: { label: 'About you', hint: 'A few lines on your work, what drives you and what you would like to do next.' },
      empty: 'Nothing here yet. A few lines help NGOs get to know you.',
    },
    experience: {
      title: 'Experience',
      legend: 'Roles',
      hint: 'Paid work and volunteering both count. Your roles are listed newest first.',
      item: (n) => `Role ${n}`,
      role: { label: 'Role' },
      organization: { label: 'Organization' },
      start: { legend: 'Started' },
      end: { legend: 'Ended' },
      current: { label: 'I am still in this role' },
      summary: { label: 'What you did' },
      add: 'Add a role',
      remove: (n) => `Remove role ${n}`,
      full: 'That is 20 roles, the most a profile can list.',
      empty: 'No roles yet. Add the work or volunteering you are proud of.',
    },
    education: {
      title: 'Education',
      legend: 'Courses',
      hint: 'Schools, colleges, courses and certificates.',
      item: (n) => `Course ${n}`,
      institution: { label: 'School, college or institute' },
      qualification: { label: 'What you studied', hint: 'Such as BA in Sociology or Diploma in Nursing.' },
      year: { label: 'Year you finished', hint: 'Or will finish.' },
      add: 'Add a course',
      remove: (n) => `Remove course ${n}`,
      full: 'That is 10 courses, the most a profile can list.',
      empty: 'No courses yet.',
    },
    skills: {
      title: 'Skills and languages',
      skills: 'Skills',
      languages: {
        legend: 'Languages',
        hint: 'The languages you speak and how well.',
        item: (n) => `Language ${n}`,
        name: { label: 'Language' },
        level: { label: 'How well' },
        add: 'Add a language',
        remove: (n) => `Remove language ${n}`,
        full: 'That is 10 languages, the most a profile can list.',
      },
      levels: [
        { value: 'native', label: 'Native or first language' },
        { value: 'fluent', label: 'Fluent' },
        { value: 'basic', label: 'Basic' },
      ],
      // "Marathi (native), English (fluent)"
      levelShort: { native: 'native', fluent: 'fluent', basic: 'basic' },
      // Offered as you type a language.
      suggestions: [
        'Assamese',
        'Bengali',
        'English',
        'Gujarati',
        'Hindi',
        'Kannada',
        'Konkani',
        'Malayalam',
        'Marathi',
        'Nepali',
        'Odia',
        'Punjabi',
        'Sanskrit',
        'Sindhi',
        'Tamil',
        'Telugu',
        'Urdu',
        'Indian Sign Language',
      ],
      noLanguages: 'No languages yet.',
    },
    looking: {
      title: 'What you are looking for',
      causes: { legend: 'Causes I care about', hint: 'Roles for you on your home follow these.' },
    },
    availability: {
      title: 'Time and place',
    },
    cv: {
      title: 'CV',
      // CvField's copy: the change is sent when the part is saved.
      field: {
        label: 'Your CV',
        hint: 'A PDF of up to 5 MB. NGOs you apply to can download it.',
        choose: 'Choose a PDF',
        change: 'Choose another',
        remove: 'Remove',
        download: 'Download',
        newTab: '(opens in a new tab)',
        picked: (name) => `${name} will be uploaded when you save.`,
        removing: 'Your CV will be removed when you save.',
        uploaded: (date) => `Uploaded ${date}`,
      },
      none: 'No CV yet. Most paid roles ask for one.',
    },
    links: {
      title: 'Links',
      legend: 'Links',
      hint: 'A portfolio, LinkedIn, GitHub or anything that shows your work. Up to 5.',
      item: (n) => `Link ${n}`,
      label: { label: 'Label', hint: 'Such as Portfolio.' },
      url: { label: 'Web address' },
      add: 'Add a link',
      remove: (n) => `Remove link ${n}`,
      full: 'That is 5 links, the most a profile can list.',
      empty: 'No links yet.',
    },
  },

  // Labels in the saved view of a part.
  summary: {
    lookingFor: 'Looking for',
    causes: 'Causes',
    hours: 'Hours a week',
    hoursValue: (hours) => `About ${hours}`,
    modes: 'How you like to work',
    place: 'Where you are',
    skills: 'Skills',
    languages: 'Languages',
  },

  // Checks run before saving. The server checks the same and has the final say.
  errors: {
    nameMissing: 'Enter your name.',
    nameTooLong: 'Keep your name to 80 characters.',
    headlineTooLong: 'Keep the headline to 120 characters.',
    aboutTooLong: 'Keep this to 2,000 characters.',
    titleMissing: 'Enter your role, such as Field coordinator.',
    titleTooLong: 'Keep the role to 100 characters.',
    organizationMissing: 'Enter where you worked or volunteered.',
    organizationTooLong: 'Keep the organization to 120 characters.',
    startMissing: 'Enter the month and year you started.',
    endMissing: 'Enter the month and year it ended, or tick “I am still in this role”.',
    yearInvalid: 'Enter the year as four digits, such as 2021.',
    tooEarly: 'Enter a date from 1950 on.',
    future: 'This date cannot be in the future.',
    endBeforeStart: 'The end date cannot be before the start date.',
    summaryTooLong: 'Keep this to 500 characters.',
    institutionMissing: 'Enter the school, college or institute.',
    institutionTooLong: 'Keep this to 120 characters.',
    qualificationMissing: 'Enter what you studied, such as BA in Sociology.',
    qualificationTooLong: 'Keep this to 100 characters.',
    courseYear: (latest) => `Enter a year from 1950 to ${latest}.`,
    languageMissing: 'Enter the language, such as Hindi.',
    languageTooLong: 'Keep the language to 40 characters.',
    languageRepeated: 'This language is listed already.',
    levelMissing: 'Pick how well you speak it.',
    labelMissing: 'Name the link, such as Portfolio.',
    labelTooLong: 'Keep the label to 40 characters.',
    urlMissing: 'Enter the link’s address.',
    urlInvalid: 'Enter a web address, such as https://myportfolio.in.',
    cvType: 'Your CV must be a PDF.',
    cvTooLarge: 'This file is larger than 5 MB. Choose a smaller one.',
  },

  preview: {
    label: 'Preview',
    title: 'What NGOs see',
    note: 'When you apply, the NGO sees your profile like this.',
    about: 'About',
    experience: 'Experience',
    education: 'Education',
    skills: 'Skills',
    languages: 'Languages',
    lookingFor: 'Looking for',
    online: 'Online',
    cv: 'CV',
    // "Volunteering · About 8 hours a week · Remote or hybrid"
    hours: (hours) => `about ${hours} hours a week`,
    newTab: '(opens in a new tab)',
  },
}
