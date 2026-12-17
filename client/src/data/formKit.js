// Copy for the development-only form kit page (/dev/forms). Sample values only.
export const formKit = {
  meta: { title: 'Form kit' },
  eyebrow: 'Development only',
  heading: { lead: 'The form', emphasis: 'kit' },
  intro:
    'Every form component in each of its states. Check them at 360, 768 and 1280 pixels, in both themes, and by keyboard. Production builds leave this page out.',
  sections: {
    text: 'Text fields',
    choices: 'Choices',
    buttons: 'Buttons',
    demo: 'Try the error summary',
  },
  fields: {
    name: { label: 'Full name', hint: 'As it should appear to NGOs.', placeholder: 'Asha Rao' },
    email: { label: 'Email address', error: 'Enter an email address like name@example.com.', value: 'asha@example' },
    phone: { label: 'Phone number', hint: 'Only shared with NGOs you apply to.' },
    disabled: { label: 'Account type', value: 'Talent' },
    password: { label: 'Password', hint: 'At least 10 characters.' },
    about: { label: 'About you', hint: 'A few lines on what you care about and what you can do.' },
    cause: { label: 'Main cause' },
    city: { label: 'City', error: 'Choose the city you live in.' },
    age: { label: 'I am 18 or older' },
    updates: { label: 'Email me when new roles match my causes', hint: 'Weekly at most. Turn it off any time.' },
    terms: { label: 'I accept the Terms and the Privacy Policy', error: 'Accept the Terms and Privacy Policy to continue.' },
    accountType: {
      legend: 'I am joining as',
      hint: 'You can only pick one for each email address.',
      error: 'Choose how you are joining.',
    },
  },
  cities: [
    { value: 'ahmedabad', label: 'Ahmedabad' },
    { value: 'bengaluru', label: 'Bengaluru' },
    { value: 'pune', label: 'Pune' },
  ],
  accountTypes: [
    { value: 'talent', label: 'I’m looking for work', description: 'Jobs and volunteering with NGOs.', icon: 'UserRound' },
    { value: 'ngo', label: 'I represent an NGO', description: 'Post roles and build your team.', icon: 'Building2' },
  ],
  buttons: {
    primary: 'Save changes',
    secondary: 'Preview',
    quiet: 'Cancel',
    loading: 'Saving…',
    disabled: 'Not available',
  },
  demo: {
    intro: 'Send it empty to see the summary take focus, then follow its links to each field.',
    submit: 'Send',
    sent: 'Everything checks out.',
    errors: {
      name: 'Enter your full name.',
      accountType: 'Choose how you are joining.',
      age: 'Confirm that you are 18 or older.',
    },
  },
}
