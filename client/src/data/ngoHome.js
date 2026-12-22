// Copy for the NGO home at /org (docs/MVP_SPEC.md, 7.4): the organization card.

export const ngoHome = {
  // After the owner closed the organization from the team page.
  closed: (name) => `${name} is closed. You can set up a new organization whenever you are ready.`,
  organization: {
    label: 'Your organization',
    loading: 'Loading your organization',
    error: { text: 'We could not load your organization.', action: 'Try again' },
    // Before NGO onboarding has made one.
    none: {
      title: 'Set up your organization',
      hint: 'Three short steps: your NGO, its verification and a look at your first role.',
      action: 'Set up your organization',
    },
    legalTypes: { trust: 'Trust', society: 'Society', section8: 'Section 8 company' },
    edit: 'Edit profile',
    verification: {
      label: 'Verification',
      unsubmitted: {
        title: 'Not verified yet',
        hint: 'Send your NGO Darpan ID, registration number and certificate. Verified NGOs get a badge and can publish roles.',
        action: 'Get verified',
      },
      pending: {
        title: 'Under review',
        hint: 'Our team is checking your details. We will email you once they are done.',
        action: 'See what you sent',
      },
      verified: {
        title: 'Verified',
        hint: 'Your badge shows on your profile and roles.',
      },
      rejected: {
        title: 'Needs changes',
        hint: 'Our team could not verify your details. See what they said, fix it and submit again.',
        action: 'Fix and submit again',
      },
    },
  },
}
