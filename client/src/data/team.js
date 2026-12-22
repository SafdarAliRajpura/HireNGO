// Copy for the team page at /org/team and the invite page at /invite/:token (docs/MVP_SPEC.md,
// B5). Headings are { lead, emphasis }; the emphasis is in italics. Dates come formatted.

export const roleNames = { owner: 'Owner', admin: 'Admin', recruiter: 'Recruiter' }

// "an Admin", "a Recruiter"
const withArticle = (role) => `${/^[AEIOU]/.test(roleNames[role]) ? 'an' : 'a'} ${roleNames[role]}`

export const team = {
  eyebrow: 'Your organization',
  heading: { lead: 'Your', emphasis: 'team' },
  intro:
    'Invite colleagues to help run your NGO on HireNGO. Admins can change everything but ownership; recruiters post roles and work with the people who apply.',
  readOnly: 'Only your organization’s owner and admins can invite people or change the team.',
  // Title of the box that explains why a change to the team did not go through.
  failedTitle: 'That did not go through',
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'your team' },
    body: 'Check your connection, then try again.',
    action: 'Try again',
  },
  // Before NGO onboarding has made the organization.
  none: {
    heading: { lead: 'Set up your', emphasis: 'organization' },
    body: 'Tell HireNGO about your NGO first, then invite your team.',
    action: 'Set up your organization',
  },
  members: {
    heading: 'Members',
    loading: 'Loading the team…',
    count: (count, max) => `${count} of ${max}`,
    you: 'You',
    joined: (date) => `Joined ${date}`,
    actionsLabel: (name) => `Change ${name}`,
    makeAdmin: 'Make admin',
    makeRecruiter: 'Make recruiter',
    makeOwner: 'Make owner',
    remove: 'Remove',
    leave: 'Leave the team',
    cancel: 'Cancel',
    working: 'Saving…',
    confirm: {
      remove: {
        question: (name) => `Remove ${name} from the team?`,
        detail: 'They lose access at once. You can invite them again later.',
        action: 'Remove',
      },
      owner: {
        question: (name) => `Make ${name} the owner?`,
        detail: 'You will become an admin, and only the new owner can hand ownership back.',
        action: 'Make owner',
      },
      leave: {
        question: (org) => `Leave ${org}?`,
        detail: 'You lose access at once. Someone on the team can invite you again.',
        action: 'Leave',
      },
    },
    ownerNote: 'As the owner you cannot leave. Make another member the owner first.',
    // Read out after each change.
    done: {
      role: (name, role) => `${name} is now ${withArticle(role)}.`,
      removed: (name) => `${name} was removed from the team.`,
      owner: (name) => `${name} is now the owner, and you are an admin.`,
    },
  },
  invite: {
    heading: 'Invite a colleague',
    intro: 'They get an email with a link that works for seven days.',
    email: {
      label: 'Their email address',
      hint: 'They join with an NGO account that uses this address.',
    },
    role: {
      legend: 'Their role',
      options: [
        {
          value: 'recruiter',
          label: 'Recruiter',
          description: 'Posts roles and works with the people who apply. Sees the team but cannot change it.',
          icon: 'BriefcaseBusiness',
        },
        {
          value: 'admin',
          label: 'Admin',
          description: 'Changes the profile, verification and team, and does all the recruiting.',
          icon: 'ShieldCheck',
        },
      ],
    },
    submit: 'Send invite',
    sending: 'Sending…',
    sent: (email) => `Invite sent to ${email}.`,
    errors: {
      emailMissing: 'Enter their email address.',
      emailInvalid: 'Enter an email address such as name@example.org.',
      roleMissing: 'Choose Admin or Recruiter.',
    },
  },
  invites: {
    heading: 'Invites waiting',
    empty: 'No invites waiting. Each invite shows here until it is accepted or withdrawn.',
    as: (role) => `As ${withArticle(role)}`,
    pending: (date) => `Works until ${date}`,
    expired: (date) => `Expired on ${date}`,
    sentBy: (name) => `sent by ${name}`,
    resend: 'Send again',
    withdraw: 'Withdraw',
    actionsLabel: (email) => `Invite to ${email}`,
    working: 'Saving…',
    resent: (email) => `Invite sent again to ${email}.`,
    withdrawn: (email) => `Invite to ${email} withdrawn.`,
    loading: 'Loading the invites…',
    loadFailed: 'We could not load the invites.',
    retry: 'Try again',
  },
  // The owner's card for closing the organization (POST /orgs/:orgId/close).
  close: {
    heading: 'Close the organization',
    body: 'Closing takes your organization off HireNGO for good. Its profile leaves the NGO directory, everyone leaves the team and invites still waiting stop working. Your own account stays, and you can set up a new organization later.',
    action: 'Close the organization',
    question: (name) => `Close ${name} for good?`,
    detail: 'This cannot be undone. To confirm, type the name of the organization.',
    nameLabel: 'Name of the organization',
    nameHint: (name) => `Type ${name}`,
    confirm: 'Close it for good',
    working: 'Closing…',
    cancel: 'Keep it open',
    errors: {
      missing: 'Type the name of the organization to confirm.',
      mismatch: (name) => `Type the name exactly as it is shown: ${name}`,
    },
  },
}

export const invitePage = {
  meta: { title: 'Team invite', description: 'Join an NGO’s team on HireNGO.' },
  eyebrow: 'Team invite',
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'the invite' },
    intro: 'Check your connection, then try again.',
    action: 'Try again',
  },
  notFound: {
    heading: { lead: 'This link does not', emphasis: 'work' },
    intro: 'Check that you opened the whole link from the email, or ask whoever invited you to send a new one.',
  },
  expired: {
    heading: { lead: 'This invite has', emphasis: 'expired' },
    intro: (org, inviter) => `Ask ${inviter || 'whoever invited you'} at ${org} to send you a new one.`,
  },
  used: {
    heading: { lead: 'This invite has been', emphasis: 'used' },
    intro: 'Someone has already joined the team with it. Log in to open your organization.',
    open: 'Open your organization',
    login: 'Log in',
  },
  pending: {
    heading: (org) => ({ lead: 'Join', emphasis: org }),
    intro: (inviter, role) => `${inviter || 'A colleague'} invited you to join the team as ${withArticle(role)}.`,
    details: { role: 'Your role', email: 'Sent to', expires: 'Works until' },
    roles: {
      admin: 'Changes the profile, verification and team, and does all the recruiting.',
      recruiter: 'Posts roles and works with the people who apply.',
    },
    signedOut: {
      body: (email) => `Log in or create an NGO account with ${email} to join.`,
      signup: 'Create an NGO account',
      login: 'Log in',
    },
    wrongEmail: {
      body: (current, invited) => `You are logged in as ${current}, but this invite is for ${invited}.`,
      action: 'Log out to use that address',
      failed: 'We could not log you out. Try again.',
    },
    noType: {
      body: 'Choose an account type first. Teams on HireNGO need an NGO account.',
      action: 'Choose your account type',
    },
    wrongType: (email) =>
      `${email} has a HireNGO account that is not an NGO account, and only NGO accounts can join a team. Ask for the invite to go to another address.`,
    accept: 'Join the team',
    accepting: 'Joining…',
    failedTitle: 'You have not joined yet',
  },
  joined: {
    heading: (org) => ({ lead: 'Welcome to', emphasis: org }),
    intro: (role) => `You are ${withArticle(role)} on the team.`,
    action: 'Open your organization',
  },
}
