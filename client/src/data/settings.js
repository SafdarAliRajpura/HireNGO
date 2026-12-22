// Copy for account settings, at /app/settings, /org/settings and /admin/settings
// (docs/MVP_SPEC.md, 6.1 and 8.2): the name, the password, the devices signed in and the
// person's data.

export const settings = {
  eyebrow: 'Your account',
  heading: { lead: 'Account', emphasis: 'settings' },
  intro: 'Your name, your password and the devices you are signed in on.',
  failedTitle: 'That did not go through',
  loadFailed: {
    heading: { lead: 'We could not load', emphasis: 'your settings' },
    body: 'Check your connection and try again. If it keeps happening, the server may be restarting.',
    action: 'Try again',
  },

  details: {
    heading: 'Your details',
    name: {
      label: 'Name',
      hint: 'The name people see on HireNGO.',
      errors: {
        missing: 'Enter your name.',
        tooLong: 'Keep your name to 80 characters or fewer.',
      },
    },
    email: {
      label: 'Email address',
      note: 'You sign in with this address. It cannot be changed here yet, so write to us if you need a different one.',
    },
    submit: 'Save name',
    submitting: 'Saving…',
    saved: 'Your name is saved.',
    unchanged: 'That is already your name.',
  },

  password: {
    heading: 'Password',
    intro: 'Choose a new password whenever you like. We will email you to say it changed.',
    current: {
      label: 'Current password',
      errors: {
        missing: 'Enter your current password.',
        wrong: 'That is not your current password.',
      },
    },
    next: { label: 'New password', same: 'Choose a password that is different from your current one.' },
    signOutOthers: {
      label: 'Sign out on my other devices',
      hint: 'Anyone signed in elsewhere will need the new password.',
    },
    submit: 'Change password',
    submitting: 'Changing…',
    done: 'Your password is changed. We have emailed you to say so.',
    doneSignedOut: 'Your password is changed and your other devices are signed out. We have emailed you to say so.',
    google: {
      body: 'You sign in with Google, so your account has no HireNGO password. If you would like one too, we can email you a link to set it.',
      action: 'Email me a link',
      sending: 'Sending…',
      sent: (email) => `We have sent a link to ${email}. It works for one hour.`,
    },
  },

  devices: {
    heading: 'Where you are signed in',
    intro: 'Sign out of any device you do not recognise, or no longer use.',
    // A device is named from its browser and system, such as "Chrome on Windows".
    name: ({ browser, os }) => {
      if (browser && os) return `${browser} on ${os}`
      return browser ?? os ?? 'Unknown device'
    },
    thisDevice: 'This device',
    signedIn: (date) => `Signed in ${date}`,
    lastActive: (date) => `last active ${date}`,
    signOut: 'Sign out',
    signOutLabel: (name) => `Sign out ${name}`,
    signingOut: 'Signing out…',
    signedOut: (name) => `${name} is signed out.`,
    alone: 'You are not signed in anywhere else.',
    everywhere: {
      heading: 'Sign out everywhere',
      body: 'Ends every session, this one included, if you think someone else may be using your account.',
      action: 'Sign out everywhere',
      question: 'Sign out on every device?',
      detail: 'This signs you out here too, and you will need to log in again.',
      confirm: 'Yes, sign out everywhere',
      working: 'Signing out…',
      cancel: 'Cancel',
    },
  },

  data: {
    heading: 'Your data',
    // Followed by a link to the site's email address (site.js).
    body: 'Downloading a copy of your data and deleting your account are on their way. Until then, write to us and we will help.',
  },
}
