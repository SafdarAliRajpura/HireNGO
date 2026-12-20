// Copy for /org/verification, where an NGO sends its verification details and follows the review
// (docs/MVP_SPEC.md, B3). The form's labels come from the verification step in ngoOnboarding.js.
// Headings are { lead, emphasis }; the emphasis is in italics.

export const orgVerification = {
  eyebrow: 'Your organization',
  heading: { lead: 'Get', emphasis: 'verified' },
  intro:
    'Verified NGOs get a badge, a public profile and can publish roles. Our team checks the details you send, usually within two working days.',
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'your verification' },
    body: 'Check your connection, then try again.',
    action: 'Try again',
  },
  // Before NGO onboarding has made the organization.
  none: {
    heading: { lead: 'Set up your', emphasis: 'organization' },
    body: 'Tell HireNGO about your NGO first, then send its details for verification.',
    action: 'Set up your organization',
  },
  cardHeading: 'Verification details',
  readOnly: 'Only your organization’s owner and admins can send or change these details.',
  badges: {
    heading: 'Badges on your profile',
    hint: 'Each badge shows a certificate our team has checked.',
    none: 'No badges. Send your 12A, 80G, CSR-1 or FCRA certificate with your details to get one.',
  },
  // Read out after each save.
  saved: 'Saved. Submit your details for review when you are ready.',
  submitted: 'Submitted for review. We will email you once our team has checked your details.',
}
