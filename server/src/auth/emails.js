// The text of the sign-in emails. Each returns { to, subject, text } for the mailer.

const SIGN_OFF = '\n\nThe HireNGO team'

export function verifyEmail({ user, url }) {
  return {
    to: user.email,
    subject: 'Confirm your email for HireNGO',
    text:
      `Hi ${user.name},\n\n` +
      `Confirm your email address to finish setting up your HireNGO account:\n${url}\n\n` +
      'The link works for 24 hours. If you did not sign up, you can ignore this email.' +
      SIGN_OFF,
  }
}

export function existingAccount({ user, loginUrl, resetUrl }) {
  return {
    to: user.email,
    subject: 'You already have a HireNGO account',
    text:
      `Hi ${user.name},\n\n` +
      'Someone tried to sign up for HireNGO with this email address. If it was you, you already have an account:\n' +
      `Log in: ${loginUrl}\n` +
      `Forgot your password? ${resetUrl}\n\n` +
      'If it was not you, you can ignore this email. Nobody can use your account without your password.' +
      SIGN_OFF,
  }
}

export function resetPassword({ user, url }) {
  return {
    to: user.email,
    subject: 'Reset your HireNGO password',
    text:
      `Hi ${user.name},\n\n` +
      `Choose a new password here:\n${url}\n\n` +
      'The link works for one hour and only once. Using it signs you out everywhere else. ' +
      'If you did not ask to reset your password, ignore this email and your password stays the same.' +
      SIGN_OFF,
  }
}
