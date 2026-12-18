// Copy for talent onboarding at /onboarding/talent (docs/MVP_SPEC.md, A2): four short steps,
// each of which can be skipped. Headings are { lead, emphasis }; the emphasis is in italics.

export const onboarding = {
  meta: {
    title: 'Set up your profile',
    description: 'Tell HireNGO what you are looking for, the causes you care about, your skills and your time.',
  },
  eyebrow: 'Your profile',
  // "Step 2 of 4"
  step: 'Step',
  of: 'of',
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'your profile' },
    body: 'Check your connection, then try again.',
    action: 'Try again',
  },
  actions: {
    back: 'Back',
    skip: 'Skip for now',
    next: 'Continue',
    finish: 'Finish',
    saving: 'Saving…',
  },
  // Shown when the server refused something that is about no field on this step.
  refused: 'Some answers could not be saved. Check them and try again.',

  steps: [
    {
      id: 'intent',
      label: 'Intent',
      heading: { lead: 'What are you', emphasis: 'looking for?' },
      intro: 'Pick one or both. You can change this whenever you like.',
      legend: 'I am looking for',
      options: [
        { value: 'job', label: 'Paid roles', description: 'Jobs with a salary at NGOs across India.', icon: 'BriefcaseBusiness' },
        { value: 'volunteer', label: 'Volunteering', description: 'Give your time and skills to a cause.', icon: 'HandHeart' },
        { value: 'project', label: 'Projects', description: 'Short pieces of paid work for NGOs.', icon: 'Puzzle', soon: 'Coming soon' },
      ],
    },
    {
      id: 'causes',
      label: 'Causes',
      heading: { lead: 'Which causes', emphasis: 'move you?' },
      intro: 'Pick as many as you like. We use them to find roles for you.',
      legend: 'Causes I care about',
    },
    {
      id: 'skills',
      label: 'Skills',
      heading: { lead: 'What can you', emphasis: 'bring?' },
      intro: 'Pick from the suggestions or type your own. Up to 30 skills.',
      chosen: 'Your skills',
      none: 'No skills yet. Pick some below or type your own.',
      remove: 'Remove', // "Remove Teaching"
      added: 'added', // "Teaching added"
      removed: 'removed',
      input: { label: 'Add a skill', hint: 'Type a skill, then press Enter or Add.', button: 'Add' },
      suggestions: 'Suggestions',
      suggestionsHint: 'Picked for the causes you chose.',
      errors: {
        blank: 'Type a skill first.',
        tooLong: 'Keep each skill to 50 characters.',
        tooMany: 'You can list up to 30 skills. Remove one to add another.',
        repeated: 'That skill is already on your list.',
      },
    },
    {
      id: 'availability',
      label: 'Availability',
      heading: { lead: 'When and where can you', emphasis: 'help?' },
      intro: 'Rough answers are fine. Every one of them is optional.',
      hours: {
        label: 'Hours a week',
        hint: 'A rough number from 1 to 60.',
        invalid: 'Enter a whole number of hours from 1 to 60.',
      },
      modes: { legend: 'How you like to work', hint: 'Pick any that suit you.' },
      city: { label: 'City', tooLong: 'Keep the city to 80 characters.' },
      state: { label: 'State or union territory' },
    },
  ],
}
