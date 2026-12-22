// Organizations and their members (docs/MVP_SPEC.md, 7.3 and 7.4). client/src/data/ngoOnboarding.js
// holds the labels for the forms.

export const LEGAL_TYPES = ['trust', 'society', 'section8']
export const ORGANIZATION_STATUSES = ['active', 'suspended', 'closed']
export const VERIFICATION_STATUSES = ['unsubmitted', 'pending', 'verified', 'rejected']
export const DOCUMENT_KINDS = ['registration', '12a', '12ab', '80g', 'csr1', 'fcra', 'other']
export const BADGES = ['12a', '80g', 'csr1', 'fcra']
export const MEMBER_ROLES = ['owner', 'admin', 'recruiter']
// Who may change the profile and verification.
export const ORG_ADMIN_ROLES = ['owner', 'admin']

export const ORG_NAME_MIN_LENGTH = 2
export const ORG_NAME_MAX_LENGTH = 120
export const ORG_DESCRIPTION_MAX_LENGTH = 1000
export const ORG_CAUSES_MIN = 1
export const ORG_CAUSES_MAX = 4
export const WEBSITE_MAX_LENGTH = 200
export const EMAIL_MAX_LENGTH = 254
export const FOUNDED_YEAR_MIN = 1800
export const REGISTRATION_NUMBER_MAX_LENGTH = 60

// The richer public profile, edited at /org/profile: a one-line mission, up to four impact
// figures ("1,200" "children taught"), the states the NGO works in, and its social pages.
export const ORG_MISSION_MAX_LENGTH = 160
export const IMPACT_MAX = 4
export const IMPACT_VALUE_MAX_LENGTH = 12
export const IMPACT_LABEL_MAX_LENGTH = 40
export const SOCIAL_LINK_MAX_LENGTH = 200
// Each social page must be on its network's site; www. and m. are allowed in front.
export const SOCIAL_NETWORKS = {
  facebook: { label: 'Facebook', domains: ['facebook.com', 'fb.com'], example: 'https://facebook.com/yourngo' },
  instagram: { label: 'Instagram', domains: ['instagram.com'], example: 'https://instagram.com/yourngo' },
  linkedin: { label: 'LinkedIn', domains: ['linkedin.com'], example: 'https://linkedin.com/company/yourngo' },
  x: { label: 'X', domains: ['x.com', 'twitter.com'], example: 'https://x.com/yourngo' },
  youtube: { label: 'YouTube', domains: ['youtube.com', 'youtu.be'], example: 'https://youtube.com/@yourngo' },
}
export const SOCIAL_NETWORK_IDS = Object.keys(SOCIAL_NETWORKS)

// NGO Darpan ID: two letters, a year and seven digits, such as MH/2019/0123456.
export const DARPAN_ID_PATTERN = /^[A-Z]{2}\/\d{4}\/\d{7}$/
export const DARPAN_ID_EXAMPLE = 'MH/2019/0123456'
// A phone number: 10 to 13 digits, with optional +, spaces, dashes and brackets.
export const PHONE_PATTERN = /^\+?[\d\s()-]+$/
export const PHONE_DIGITS_MIN = 10
export const PHONE_DIGITS_MAX = 13

// Who made the sample organizations that `npm run seed` loads from the sample NGOs, so the seed can
// replace them without touching real ones. No account has this id.
export const SAMPLE_CREATOR_ID = '000000000000000000000000'
