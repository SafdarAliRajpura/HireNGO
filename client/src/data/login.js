// Copy for the login page (/login).
export const login = {
  meta: {
    title: 'Log in',
    description: 'Log in to HireNGO to follow your applications, run your NGO’s roles or keep the platform safe.',
  },
  eyebrow: 'Welcome back',
  heading: { lead: 'Log in to', emphasis: 'your workroom' },
  intro: 'Pick up the threads where you left them: applications, roles and messages.',
  signedOut: 'You are signed out. See you soon.',
  fields: {
    email: { label: 'Email address' },
    password: { label: 'Password' },
  },
  submit: 'Log in',
  submitting: 'Logging in…',
  forgot: 'Forgot your password?',
  newHere: 'New to HireNGO?',
  signup: 'Create an account',
  errors: {
    emailMissing: 'Enter your email address.',
    emailInvalid: 'Enter an email address like name@example.com.',
    passwordMissing: 'Enter your password.',
    wrongDetails: 'The email or password is not right. Check both and try again.',
    notVerified: 'Confirm your email address first. We have sent a new link to your inbox.',
    tooMany: 'Too many attempts. Wait a few minutes, then try again.',
    // Shown only if the server's own message (which says how many minutes) is missing.
    locked: 'Too many wrong passwords for this email address. Try again in 15 minutes, or choose a new password.',
    offline: 'We could not reach HireNGO. Check your connection and try again.',
    twoFactor: 'This account uses two-factor sign-in, which this page does not support yet.',
    unknown: 'Something went wrong on our side. Please try again.',
    // Google sent the person back here with ?error= (they cancelled, or sign-in failed).
    google: 'Google sign-in did not finish. Try again, or log in with your email and password.',
  },
}
