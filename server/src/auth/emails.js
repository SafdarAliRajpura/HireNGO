// The sign-in emails. Each returns { to, subject, text, html } for the mailer; the layout in
// src/emails/layout.js turns the content below into both versions.
import { renderEmail } from '../emails/layout.js'

// What a new account goes on to do, by account type.
const NEXT_STEP = {
  talent: 'then start finding meaningful work and volunteering with NGOs',
  ngo: 'then start finding people for your cause',
}

function greeting(user) {
  return user.name ? `Hi ${user.name},` : 'Hi there,'
}

export function verifyEmail({ user, url, appUrl }) {
  const next = NEXT_STEP[user.accountType]
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: 'Confirm your email for HireNGO',
        preheader: 'One click to finish setting up your HireNGO account.',
        eyebrow: 'Confirm your email',
        heading: { text: "You're almost", emphasis: 'woven in' },
        greeting: greeting(user),
        paragraphs: [
          `Welcome to HireNGO. Confirm your email address to finish setting up your account${next ? `, ${next}` : ''}.`,
        ],
        action: { label: 'Confirm my email', url },
        note: 'This link works for 24 hours.',
        safety: 'If you did not sign up, you can ignore this email.',
        reason: 'You got this email because this address was used to sign up for HireNGO.',
      },
      { siteUrl: appUrl },
    ),
  }
}

export function existingAccount({ user, appUrl }) {
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: 'You already have a HireNGO account',
        preheader: 'Someone tried to sign up with this address. If it was you, log in instead.',
        eyebrow: 'Already a member',
        heading: { text: "You're already part of", emphasis: 'the weave' },
        greeting: greeting(user),
        paragraphs: [
          'Someone tried to sign up for HireNGO with this email address. If it was you, you already have an account, so log in instead.',
        ],
        action: { label: 'Log in', url: `${appUrl}/login` },
        links: [{ before: 'Forgot your password?', label: 'Choose a new one', url: `${appUrl}/forgot-password` }],
        note: 'Nobody can use your account without your password.',
        safety: 'If it was not you, you can ignore this email.',
        reason: 'You got this email because someone tried to sign up for HireNGO with this address.',
      },
      { siteUrl: appUrl },
    ),
  }
}

export function resetPassword({ user, url, appUrl }) {
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: 'Reset your HireNGO password',
        preheader: 'Choose a new password. The link works for one hour.',
        eyebrow: 'Password reset',
        heading: { text: 'Pick up the', emphasis: 'thread again' },
        greeting: greeting(user),
        paragraphs: ['We got a request to reset the password for your HireNGO account. Choose a new one below.'],
        action: { label: 'Choose a new password', url },
        note: 'This link works for one hour and only once. Using it signs you out everywhere else.',
        safety: 'If you did not ask to reset your password, ignore this email and your password stays the same.',
        reason: 'You got this email because a password reset was asked for on HireNGO with this address.',
      },
      { siteUrl: appUrl },
    ),
  }
}

/**
 * Sent whenever the password changes, from settings or through a reset link (docs/MVP_SPEC.md,
 * 9). It cannot be turned off.
 */
export function passwordChanged({ user, appUrl }) {
  return {
    to: user.email,
    ...renderEmail(
      {
        subject: 'Your HireNGO password was changed',
        preheader: 'If this was you, there is nothing more to do.',
        eyebrow: 'Password changed',
        heading: { text: 'Your password has', emphasis: 'changed' },
        greeting: greeting(user),
        paragraphs: ['The password for your HireNGO account was just changed. If you did this, there is nothing more to do.'],
        action: { label: 'Choose a new password', url: `${appUrl}/forgot-password` },
        note: 'Choosing a new password signs out every device that uses your account.',
        safety: 'If you did not change your password, choose a new one straight away.',
        reason: 'You got this email because the password for your HireNGO account changed.',
      },
      { siteUrl: appUrl },
    ),
  }
}
