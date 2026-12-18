// Copy for the public account pages: sign-up (/signup), its "Check your email" step, email
// confirmation (/verify-email) and password reset (/forgot-password and /reset-password).
// The login page has its own file, login.js.

// Rules for a new password, shared by sign-up and password reset (docs/MVP_SPEC.md, 6.1).
export const newPassword = {
  hint: 'At least 10 characters. A short phrase you will remember works well.',
  errors: {
    missing: 'Enter a password.',
    tooShort: 'Use at least 10 characters.',
    tooLong: 'Use 128 characters or fewer.',
    breached: 'This password has appeared in a data breach, so it is easy to guess. Choose a different one.',
  },
}

// Problems that are about no field in particular.
export const requestErrors = {
  tooMany: 'Too many attempts. Wait a few minutes, then try again.',
  offline: 'We could not reach HireNGO. Check your connection and try again.',
  unknown: 'Something went wrong on our side. Please try again.',
}

export const emailField = {
  label: 'Email address',
  errors: {
    missing: 'Enter your email address.',
    invalid: 'Enter an email address like name@example.com.',
  },
}

export const signup = {
  meta: {
    title: 'Sign up',
    description:
      'Create a free HireNGO account to apply for jobs and volunteering with NGOs, or to post your NGO’s roles.',
  },
  eyebrow: 'Join HireNGO',
  heading: { lead: 'Add your thread to', emphasis: 'the weave' },
  intro: 'One free account, whether you are looking for meaningful work or hiring for your NGO.',
  accountType: {
    legend: 'I am joining as',
    options: [
      { value: 'talent', label: 'I’m looking for work', description: 'Jobs and volunteering with NGOs.', icon: 'UserRound' },
      { value: 'ngo', label: 'I represent an NGO', description: 'Post roles and build your team.', icon: 'Building2' },
    ],
  },
  fields: {
    name: { label: 'Full name' },
    password: { label: 'Password' },
    age: { label: 'I am 18 or older' },
    terms: {
      before: 'I agree to the',
      termsLink: 'Terms of Service',
      between: 'and the',
      privacyLink: 'Privacy Policy',
      newTab: '(opens in a new tab)',
    },
  },
  submit: 'Create account',
  submitting: 'Creating your account…',
  haveAccount: 'Already have an account?',
  login: 'Log in',
  errors: {
    accountTypeMissing: 'Choose whether you are looking for work or represent an NGO.',
    nameMissing: 'Enter your name.',
    nameTooLong: 'Keep your name to 80 characters or fewer.',
    ageMissing: 'Confirm that you are 18 or older.',
    termsMissing: 'Accept the Terms of Service and Privacy Policy to continue.',
  },
}

export const checkEmail = {
  eyebrow: 'One more step',
  heading: { lead: 'Check your', emphasis: 'email' },
  sentBefore: 'We have sent a link to',
  sentAfter: '. Open it within 24 hours to confirm your address and finish signing up.',
  spam: 'Nothing yet? It can take a minute or two, so check your spam folder too.',
  resend: 'Send the link again',
  resending: 'Sending…',
  resent: 'Sent. Look for the newest email.',
  waitBefore: 'You can send it again in',
  waitAfter: 'seconds.',
  wrongAddress: 'Wrong address?',
  startAgain: 'Start again',
}

export const verifyEmail = {
  meta: { title: 'Confirm your email' },
  confirmed: {
    eyebrow: 'All set',
    heading: { lead: 'Your email is', emphasis: 'confirmed' },
    intro: 'Log in to carry on where you left off.',
    login: 'Log in',
  },
  expired: {
    eyebrow: 'Link expired',
    heading: { lead: 'This link has', emphasis: 'expired' },
    intro: 'Confirmation links work for 24 hours. Enter your email and we will send a fresh one.',
  },
  invalid: {
    eyebrow: 'Link not working',
    heading: { lead: 'This link does not', emphasis: 'work' },
    intro: 'It may have been copied only in part. Enter your email and we will send a fresh one.',
  },
  problem: {
    eyebrow: 'Almost there',
    heading: { lead: 'We could not', emphasis: 'sign you in' },
    intro: 'Your email may be confirmed already. Try logging in.',
    login: 'Log in',
  },
  resend: {
    submit: 'Send a new link',
    submitting: 'Sending…',
    sentBefore: 'If',
    sentAfter: 'has an account waiting to be confirmed, a new link is on its way.',
  },
  login: 'Back to log in',
}

export const forgotPassword = {
  meta: {
    title: 'Forgot your password',
    description: 'Get a link to choose a new password for your HireNGO account.',
  },
  eyebrow: 'Forgot your password?',
  heading: { lead: 'Choose a', emphasis: 'new one' },
  intro: 'Enter the email you signed up with and we will send you a link to choose a new password.',
  submit: 'Send reset link',
  submitting: 'Sending…',
  sent: {
    eyebrow: 'Link on its way',
    heading: { lead: 'Check your', emphasis: 'email' },
    before: 'If an account uses',
    after: ', a link to choose a new password is on its way. It works for one hour.',
    spam: 'Nothing after a few minutes? Check your spam folder, or try again.',
    tryAgain: 'Use a different email',
  },
  login: 'Back to log in',
}

export const resetPassword = {
  meta: { title: 'Choose a new password' },
  eyebrow: 'Almost there',
  heading: { lead: 'Choose a new', emphasis: 'password' },
  intro: 'Saving it also signs you out on every other device.',
  field: { label: 'New password' },
  submit: 'Save new password',
  submitting: 'Saving…',
  done: {
    eyebrow: 'All done',
    heading: { lead: 'Password', emphasis: 'changed' },
    intro: 'Log in with your new password.',
    login: 'Log in',
  },
  invalid: {
    eyebrow: 'Link expired',
    heading: { lead: 'This link has', emphasis: 'expired' },
    intro: 'Reset links work for one hour and only once. Ask for a new one and use the newest email.',
    action: 'Send a new link',
  },
}

// "Continue with Google" on the sign-up and log-in pages, shown only when the server has it set up.
export const google = {
  signUp: 'Sign up with Google',
  logIn: 'Continue with Google',
  opening: 'Opening Google…',
  // Between the Google button and the email form.
  or: 'or with your email',
  // When Google could not be reached from this page.
  failed: 'We could not open Google sign-in. Try again, or use your email.',
}

// /welcome: someone who signed up with Google says which kind of account it is, as the sign-up
// form would have asked.
export const welcome = {
  meta: {
    title: 'Finish signing up',
    description: 'Tell HireNGO whether you are looking for work or represent an NGO.',
  },
  eyebrow: 'Welcome to HireNGO',
  heading: { lead: 'One last', emphasis: 'thread' },
  intro: (name) =>
    `${name ? `Hello ${name}. ` : ''}You signed up with Google. Tell us how you will use HireNGO; this cannot be changed later.`,
  submit: 'Continue',
  submitting: 'Saving…',
}
