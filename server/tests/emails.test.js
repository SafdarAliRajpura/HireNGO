// The sign-in emails and their layout: both versions carry the link, names cannot add HTML, and
// the HTML stays light enough for every inbox.
import { describe, expect, it } from 'vitest'
import { existingAccount, passwordChanged, resetPassword, verifyEmail } from '../src/auth/emails.js'
import { escapeHtml } from '../src/emails/layout.js'

const appUrl = 'https://hirengo.example'
const url = `${appUrl}/api/v1/auth/verify-email?token=abc&callbackURL=%2Fverify-email`
const asha = { name: 'Asha Rao', email: 'asha@test.example', accountType: 'talent' }

const firstLink = (text) => text.match(/https?:\/\/\S+/)?.[0]

describe('sign-in emails', () => {
  it('puts the confirmation link in the text and in the HTML button', () => {
    const email = verifyEmail({ user: asha, url, appUrl })

    expect(email).toMatchObject({ to: asha.email, subject: 'Confirm your email for HireNGO' })
    expect(firstLink(email.text)).toBe(url)
    expect(email.text).toContain('Hi Asha Rao,')
    expect(email.html).toContain(`href="${escapeHtml(url)}"`)
    expect(email.html).toContain('Confirm my email')
    expect(email.html).toContain('One click to finish setting up your HireNGO account.')
  })

  it('tells each account type what comes next', () => {
    expect(verifyEmail({ user: asha, url, appUrl }).text).toContain('meaningful work and volunteering with NGOs')
    expect(verifyEmail({ user: { ...asha, accountType: 'ngo' }, url, appUrl }).text).toContain('people for your cause')

    const plain = verifyEmail({ user: { ...asha, accountType: undefined }, url, appUrl }).text
    expect(plain).toContain('finish setting up your account.')
    expect(plain).not.toContain('then start')
  })

  it('sends someone who already has an account to log in, with a way back in', () => {
    const email = existingAccount({ user: asha, appUrl })

    expect(email.subject).toBe('You already have a HireNGO account')
    expect(firstLink(email.text)).toBe(`${appUrl}/login`)
    expect(email.text).toContain(`${appUrl}/forgot-password`)
    expect(email.html).toContain(`href="${appUrl}/login"`)
    expect(email.html).toContain(`href="${appUrl}/forgot-password"`)
  })

  it('puts the reset link first and says how long it works', () => {
    const resetUrl = `${appUrl}/api/v1/auth/reset-password/abc?callbackURL=%2Freset-password`
    const email = resetPassword({ user: asha, url: resetUrl, appUrl })

    expect(email.subject).toBe('Reset your HireNGO password')
    expect(firstLink(email.text)).toBe(resetUrl)
    expect(email.html).toContain('one hour and only once')
  })

  it('tells people their password changed, with a way to choose another', () => {
    const email = passwordChanged({ user: asha, appUrl })

    expect(email).toMatchObject({ to: asha.email, subject: 'Your HireNGO password was changed' })
    expect(firstLink(email.text)).toBe(`${appUrl}/forgot-password`)
    expect(email.html).toContain(`href="${appUrl}/forgot-password"`)
    expect(email.text).toContain('If you did not change your password')
  })

  it('greets people with no name on the account', () => {
    expect(verifyEmail({ user: { ...asha, name: '' }, url, appUrl }).text).toMatch(/^Hi there,/)
  })
})

describe('email layout', () => {
  it('shows a name as text, never as HTML', () => {
    const user = { ...asha, name: '<img src=x onerror=alert(1)> "Asha" & co' }
    const { html } = verifyEmail({ user, url, appUrl })

    expect(html).not.toContain('<img')
    expect(html).toContain('Hi &lt;img src=x onerror=alert(1)&gt; &quot;Asha&quot; &amp; co,')
  })

  it('loads nothing from elsewhere and stays under the size where Gmail cuts emails off', () => {
    for (const email of [
      verifyEmail({ user: asha, url, appUrl }),
      existingAccount({ user: asha, appUrl }),
      resetPassword({ user: asha, url, appUrl }),
      passwordChanged({ user: asha, appUrl }),
    ]) {
      expect(email.html).toMatch(/^<!DOCTYPE html>/)
      expect(email.html).not.toMatch(/<img|<link|src=|url\(/i)
      expect(Buffer.byteLength(email.html)).toBeLessThan(100 * 1024)
    }
  })
})
