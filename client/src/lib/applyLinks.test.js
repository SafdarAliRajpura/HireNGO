import { describe, expect, it } from 'vitest'
import { composeLinks } from './applyLinks.js'

const EMAIL = {
  to: 'careers@vidyadeep.example',
  subject: 'Application: Maths & Science Fellow',
  body: 'Dear team,\n\nI would like to apply.',
}

describe('composeLinks', () => {
  const links = composeLinks(EMAIL)

  it('opens Gmail’s compose page with everything filled in', () => {
    const url = new URL(links.gmail)
    expect(url.origin).toBe('https://mail.google.com')
    expect(url.searchParams.get('view')).toBe('cm')
    expect(url.searchParams.get('to')).toBe(EMAIL.to)
    expect(url.searchParams.get('su')).toBe(EMAIL.subject)
    expect(url.searchParams.get('body')).toBe(EMAIL.body)
  })

  it('opens Outlook’s compose page with everything filled in', () => {
    const url = new URL(links.outlook)
    expect(url.origin + url.pathname).toBe('https://outlook.live.com/mail/0/deeplink/compose')
    expect(url.searchParams.get('to')).toBe(EMAIL.to)
    expect(url.searchParams.get('subject')).toBe(EMAIL.subject)
    expect(url.searchParams.get('body')).toBe(EMAIL.body)
  })

  it('gives the email app a mailto: link, with spaces, & and line breaks encoded', () => {
    expect(links.app).toBe(
      'mailto:careers@vidyadeep.example?subject=Application%3A%20Maths%20%26%20Science%20Fellow&body=Dear%20team%2C%0A%0AI%20would%20like%20to%20apply.',
    )
  })
})
